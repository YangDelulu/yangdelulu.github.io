import type { CalculationContext } from './calculationData'
import { combatRules } from './combatRules'
import { reviewedFingerprint, type CoverageHistory } from './reviewedFingerprint'
import { standardAutomaticAttributeLevels } from './progressionRules'
import { effectSignature } from './itemCoverage'
import snapshot from '../../data/dota.json' with { type: 'json' }
import coverage from './coverage.json' with { type: 'json' }
import { applyTalentAttributes, createHeroContext, genericTalentEffects, talentLevel } from './heroEngine'
import type { HeroState } from './heroEngine'
import { heroModels } from './heroes/index'
import { heroSpentAttributePoints } from './attributeSkills'
import { heroEffectSignature } from './heroCoverage'
import heroCoverage from './heroCoverage.json' with { type: 'json' }
import { itemMaintenanceWarning, maintenanceWarnings } from './maintenance'
import { targetHealth, targetMana } from './target'
import { attackItemProcs, cooldownProcRate, onHitValue } from './attackItemProcs'

export interface Ability {
  key: string
  name: string
  description: string
  values: Record<string, number[] | undefined>
  shardValues: Record<string, number[] | undefined>
  bonuses: Record<string, { name: string; value: number; operation: number }[] | undefined>
  maxLevel?: number
  requiredLevel?: number
  levelsBetweenUpgrades?: number
  type?: number
  innate?: boolean
  grantedByScepter?: boolean
  grantedByShard?: boolean
  hasScepter?: boolean
  hasShard?: boolean
  scepterDescription?: string
  shardDescription?: string
  scepterValues?: Record<string, number[] | undefined>
  rawValues?: Record<string, unknown>
  notes?: string[]
  behavior?: string
  cooldowns?: number[]
  durations?: number[]
  damages?: number[]
  damageType?: number
  linkedAbility?: string
  dependentOnAbility?: string
}

export interface Hero {
  id: number
  key: string
  name: string
  primary: number
  ranged: boolean
  attributes: number[]
  gains: number[]
  damageMin: number
  damageMax: number
  baseDamageMin: number
  baseDamageMax: number
  bat: number
  baseAttackSpeed: number
  baseArmor?: number
  baseMovementSpeed?: number
  baseHealth?: number
  baseMana?: number
  attackPoint?: number
  projectileSpeed?: number
  abilities: Ability[]
  talents: Ability[]
}

export interface Item {
  id: number
  key: string
  name: string
  cost: number
  description: string
  notes?: string[]
  values: Record<string, number[] | undefined>
  recipes: string[][]
  quality: string
  state?: ItemState
}

export interface ItemState {
  active: boolean
  treads: number
  desolatorDamage: number
}

export const defaultItemState: ItemState = { active: true, treads: 1, desolatorDamage: 12 }

const itemBuffNames: Record<string, string> = {
  armlet: 'Unholy Strength', berserkers_sabatons: 'Mordiggian’s Oath', solar_crest: 'Self-cast Shine', mask_of_madness: 'Berserk', swift_blink: 'Swift Blink',
  ancient_janggo: 'Endurance', boots_of_bearing: 'Endurance', radiance: 'Burn',
  dagon: 'Energy Burst', dagon_2: 'Energy Burst', dagon_3: 'Energy Burst', dagon_4: 'Energy Burst', dagon_5: 'Energy Burst',
}

export function itemBuffName(item: Item): string | undefined {
  if (item.key === 'solar_crest' && !item.values.self_efficacy) return undefined
  return itemBuffNames[item.key]
}

export function itemState(item: Item, settings: Settings): ItemState {
  return { ...defaultItemState, ...(item.state ?? settings.itemStates[item.key]) }
}

export function equipItem(item: Item, settings: Settings): Item {
  return { ...item, state: { ...itemState(item, settings) } }
}

export interface Settings {
  calculationContext?: CalculationContext
  heroState?: HeroState
  level: number
  armor: number
  resistance: number
  targetHealth: number
  targetHealthPercent: number
  targetMana: number
  targetManaPercent: number
  replenishingMana: boolean
  attributePoints: number
  fierySoul: number
  fieryStacks: number
  linaDamageTalent: boolean
  linaSpeedTalent: boolean
  linaCritTalent: boolean
  linaSupercharge: boolean
  linaFlameCloak: boolean
  focusFire: number
  focusTalent: boolean
  itemStates: Record<string, Partial<ItemState>>
  shard: boolean
  scepterBlessing: boolean
  consumedMoon: boolean
}

export const defaults: Settings = {
  level: 1, armor: 0, resistance: 25, targetHealth: 2000, targetHealthPercent: 100, targetMana: 1000, targetManaPercent: 100, replenishingMana: true,
  attributePoints: 0, fierySoul: 0, fieryStacks: 7, linaDamageTalent: false,
  linaSpeedTalent: false, linaCritTalent: false, linaSupercharge: false,
  linaFlameCloak: false, focusFire: 0, focusTalent: false, itemStates: {},
  shard: false, scepterBlessing: false, consumedMoon: false,
}

export function value(item: Pick<Item, 'values' | 'key'>, name: string): number {
  const values = item.values[name] ?? []
  const index = item.key.startsWith('dagon_') ? Number(item.key.split('_')[1]) - 1 : 0
  return values[Math.min(index, values.length - 1)] ?? 0
}

export function abilityValue(hero: Hero, ability: string, field: string, rank = 1): number {
  const values = hero.abilities.find(a => a.key === ability)?.values[field] ?? []
  return rank > 0 ? (values[Math.min(rank - 1, values.length - 1)] ?? 0) : 0
}

export function talentBonus(hero: Hero, ability: string, field: string, talent: string): number {
  if (!hero.talents.some(entry => entry.key === talent)) return 0
  return hero.abilities.find(a => a.key === ability)?.bonuses[field]?.find(b => b.name === talent)?.value ?? 0
}

export const basicRankLimit = (level: number) => Math.min(4, Math.ceil(level / 2))
export const ultimateRankLimit = (level: number) => level >= 18 ? 3 : level >= 12 ? 2 : level >= 6 ? 1 : 0
export const attributePointLimit = (level: number) => Math.min(7, Math.max(0, Math.floor(level / 2)))
export const automaticAttributeLevels = standardAutomaticAttributeLevels
export const automaticAttributePoints = (level: number) => automaticAttributeLevels.filter(unlock => level >= unlock).length
// Standard three basics and ultimate; talents spend separate points.
export const spentAttributePoints = (level: number, selected: number) => Math.min(attributePointLimit(level), Math.max(automaticAttributePoints(level), selected))

export function armorMultiplier(armor: number): number {
  return 1 - (0.06 * armor) / (1 + 0.06 * Math.abs(armor))
}

// Highest critical strike wins when multiple independent rolls succeed.
export function expectedCrit(crits: { chance: number; multiplier: number; minMultiplier?: number }[]): number {
  if (crits.some(crit => crit.minMultiplier !== undefined)) {
    const distributions = crits.map(crit => {
      const low = Math.round((crit.minMultiplier ?? crit.multiplier) * 100)
      const high = Math.round(crit.multiplier * 100)
      const count = Math.max(1, high - low + 1)
      return { chance: crit.chance, values: Array.from({ length: count }, (_, i) => (low + i) / 100) }
    })
    const outcomes = [...new Set([1, ...distributions.flatMap(d => d.values)])].sort((a, b) => a - b)
    let previous = 0
    return outcomes.reduce((total, outcome) => {
      const cumulative = outcome < 1 ? 0 : distributions.reduce((product, d) => product * (1 - d.chance + d.chance * d.values.filter(value => value <= outcome).length / d.values.length), 1)
      const probability = cumulative - previous
      previous = cumulative
      return total + probability * outcome
    }, 0)
  }
  let remaining = 1
  let result = 0
  for (const crit of [...crits].sort((a, b) => b.multiplier - a.multiplier)) {
    result += remaining * crit.chance * crit.multiplier
    remaining *= 1 - crit.chance
  }
  return result + remaining
}

const unsupported: Record<string, string> = {
  revenants_brooch: 'Phantom Critical and its interactions with other crits need validation.',
  hydras_breath: 'Miasma burn is included; ranged Polycephaly primary-hit and attack-modifier interactions still need validation.',
  specialists_array: 'Specialist’s Array attack procs need validation.',
  basher: 'Bash cooldown and proc distribution need validation.',
  abyssal_blade: 'Bash cooldown and proc distribution need validation.',
  echo_sabre: 'Echo Strike’s temporary attack speed and cooldown are not modeled yet.',
  harpoon: 'Echo Strike’s temporary attack speed and cooldown are not modeled yet.',
}

// Numeric balance changes can refresh automatically; new fields or rewritten
// effects require review instead of silently acquiring a misleading ranking.
export { effectSignature } from './itemCoverage'

const reviewedItems: Record<string, string> = coverage.items
const reviewedHeroes: Record<string, string> = heroCoverage.heroes
const itemHistory: CoverageHistory & typeof coverage = coverage
const heroHistory: CoverageHistory & typeof heroCoverage = heroCoverage
const heroSignatures = new WeakMap<Hero, string>()

export function heroLimitation(hero: Hero, patch?: string): string | undefined {
  const reviewed = reviewedFingerprint(reviewedHeroes, heroHistory.patches, hero.key, patch)
  if (!reviewed) return `${hero.name}: this hero has no supported ability model; calculations need validation.`
  let signature = heroSignatures.get(hero)
  if (signature === undefined) {
    signature = heroEffectSignature(hero)
    heroSignatures.set(hero, signature)
  }
  if (reviewed !== signature) return `${hero.name}: abilities differ from the supported version; attack calculations need validation.`
}

export function itemLimitation(item: Item, hero: Hero, settings?: Settings): string | undefined {
  const review = itemMaintenanceWarning(item.key, settings?.calculationContext?.maintenance)
  if (review) return review
  if (reviewedFingerprint(reviewedItems, itemHistory.patches, item.key, settings?.calculationContext?.patch) !== effectSignature(item)) return 'This item’s effects differ from the supported version; its calculations need validation.'
  if (hero.ranged && ['echo_sabre', 'harpoon'].includes(item.key)) return undefined
  if (!hero.ranged && item.key === 'hydras_breath') return undefined
  return unsupported[item.key]
}

export function itemNote(item: Item): string {
  if (/^dagon(?:_[2-5])?$/.test(item.key)) return 'Passive stats apply to right-click DPS. Energy Burst fires at the start of the burst window and on cooldown when enabled.'
  const notes: Record<string, string> = {
    power_treads: 'Uses the selected Power Treads attribute.',
    butterfly: 'Amplifies base attack speed and agility-derived attack speed; one passive applies.',
    greater_crit: 'Independent crit rolls; only the highest successful crit applies.',
    lesser_crit: 'Independent crit rolls; only the highest successful crit applies.',
    maelstrom: 'One target hit per lightning proc. Only the earliest-equipped Chain Lightning item applies.',
    mjollnir: 'Only the earliest-equipped Chain Lightning item applies; no retaliatory Static Charge damage.',
    monkey_king_bar: 'Pierce stacks with other proc items; multiple MKB copies share one Pierce source.',
    javelin: 'Pierce stacks with other proc items, including additional Javelins.',
    bloodthorn: item.values.passive_proc_damage ? 'Passive Pierce stacks, including additional Bloodthorns; Soul Rend is not modeled.' : 'Passive stats apply. Soul Rend is outside the damage model.',
    diffusal_blade: 'Mana Break requires the replenishing-mana dummy option.',
    disperser: 'Mana Break requires the replenishing-mana dummy option; does not stack with Diffusal.',
    desolator: 'Corruption applied. Soul Stealer bonus is set in the item buff controls.',
    assault: 'Includes the self attack-speed aura and target armor reduction.',
    vladmir: 'Damage aura amplifies base damage, including attribute damage.',
    radiance: 'Burn adds magical DPS while toggled on and the dummy is within the burn radius. Multiple copies do not stack.',
    hydras_breath: 'Miasma uses the dummy’s maximum HP, spell amplification and magic resistance. Attacks refresh one poison; copies do not stack. Ranged Polycephaly remains unverified.',
    manta: 'Hero’s attacks only; illusions are not included.',
    hurricane_pike: 'Passive attributes only; the five-attack active burst is not included.',
    rapier: 'Attack-damage mode, including its base damage bonus.',
    witch_blade: 'Poison included at its repeat interval; no secondary targets.',
    devastator: 'Poison included; active magic-resistance reduction is not enabled.',
    bfury: 'Primary hero target only; no cleave, creep bonus, or quelling upgrade.',
    quelling_blade: 'The dummy counts as a hero; creep-only damage does not apply.',
    ultimate_scepter: 'Enables the hero’s selected Scepter upgrades. Consumed Blessing enables the same upgrades without the equipped item’s attributes.',
    aghanims_shard: 'Enables the hero’s Shard upgrades. Select the relevant attack buff or scenario in the hero controls.',
    moon_shard: 'Equipped attack speed; use the Moon Shard icon below inventory for the separate consumed bonus.',
    solar_crest: item.values.self_efficacy ? 'Includes self-cast Shine attack speed and movement speed while enabled.' : 'Includes passive movement speed. Shine’s allied attack-speed buff is outside this model.',
    orchid: 'Passive stats only; Soul Burn’s delayed damage is not included.',
    invis_sword: 'Sustained attacks only; the invisibility-breaking hit is not included.',
    silver_edge: 'Sustained attacks only; the invisibility-breaking hit is not included.',
  }
  return notes[item.key] ?? 'Passive stats apply. Spell casts, summons, and incoming-damage effects are outside this model.'
}

export interface Result {
  dps: number
  physical: number
  magical: number
  pure: number
  effectiveBat: number
  ranged: boolean
  radianceBurn: number
  hydraBurn: number
  attributes: number[]
  attackDamage: number
  attackSpeed: number
  uncappedAttackSpeed: number
  attacksPerSecond: number
  critMultiplier: number
  effectiveArmor: number
  spellFactor: number
  incomingSpellFactor: number
  magicMitigation: number
  continuousDps: number
  echoDps: number
  continuousEchoDps: number
  allDamageMultiplier: number
  damageEcho?: { type: 'physical' | 'magical' | 'pure'; pct: number; spellOnly?: boolean }
  burstWarnings: string[]
  warnings: string[]
}

export function calculate(hero: Hero, items: Item[], input: Settings): Result {
  const level = Math.min(30, Math.max(1, Math.floor(input.level)))
  const attributes = hero.attributes.map((base, i) => base + hero.gains[i] * (level - 1)
    + 2 * heroSpentAttributePoints(hero, level, input.attributePoints))
  const warnings: string[] = maintenanceWarnings(hero, items, input)
  const heroWarning = heroLimitation(hero, input.calculationContext?.patch)
  if (heroWarning) warnings.push(heroWarning)
  if (items.filter(i => i.key === 'butterfly').length > 1) warnings.push('Multiple Butterfly passives need stacking validation.')
  if (items.filter(i => value(i, 'spell_amp') > 0).length > 1) warnings.push('Multiple item spell-amplification sources need stacking validation.')
  const has = (key: string) => items.some(item => item.key === key)
  if (has('vladmir') && has('ristuls_devotion')) warnings.push('Vladmir and Ristul aura stacking needs validation.')
  if (has('armlet') && has('berserkers_sabatons')) warnings.push('Armlet and Mordiggian’s Oath stacking needs validation.')
  const best = (key: string, field: string) => Math.max(0, ...items.filter(i => i.key === key).map(i => value(i, field)))
  let flatDamage = 0
  let bonusSpeed = 0
  let damageFactor = 1
  let baseDamagePct = 0
  let spellAmp = Math.max(0, ...items.map(i => value(i, 'spell_amp')), ...items.filter(i => i.key === 'caster_rapier').map(i => value(i, 'bonus_spell_amp')))
  const crits: { chance: number; multiplier: number; minMultiplier?: number; cooldown?: number; item?: boolean }[] = []
  // Consumed Moon Shard is separate from the six inventory slots.
  if (input.consumedMoon) bonusSpeed += (input.calculationContext?.items ?? snapshot.items).find(i => i.key === 'moon_shard')?.values.consumed_bonus?.[0] ?? 0

  for (const item of items) {
    const all = value(item, 'bonus_all_stats') + value(item, 'bonus_stats')
    attributes[0] += all + value(item, 'bonus_strength') + value(item, 'bonus_str') + value(item, 'strength')
    attributes[1] += all + value(item, 'bonus_agility') + value(item, 'agility')
    attributes[2] += all + value(item, 'bonus_intellect')
    flatDamage += value(item, 'bonus_damage')
    if (['specialists_array', 'hydras_breath'].includes(item.key)) flatDamage += value(item, 'damage')
    // Hurricane Pike's named attack-speed field belongs to its active, not its stats.
    if (item.key !== 'hurricane_pike') bonusSpeed += value(item, 'bonus_attack_speed')
    bonusSpeed += value(item, 'bonus_speed')
    if (item.key === 'phase_boots') flatDamage += value(item, hero.ranged ? 'bonus_damage_range' : 'bonus_damage_melee')
    if (item.key === 'power_treads') attributes[itemState(item, input).treads] += value(item, 'bonus_stat')
    if (item.key === 'rapier') flatDamage += value(item, 'bonus_damage_base')
    if (['greater_crit', 'lesser_crit'].includes(item.key)) crits.push({ chance: value(item, 'crit_chance') / 100, multiplier: value(item, 'crit_multiplier') / 100, item: true })
  }
  const activeBonus = (key: string, field: string) => Math.max(0, ...items.filter(i => i.key === key && itemState(i, input).active).map(i => value(i, field)))
  attributes[0] += Math.max(activeBonus('armlet', 'unholy_bonus_strength'), activeBonus('berserkers_sabatons', 'unholy_bonus_strength'))
  flatDamage += Math.max(activeBonus('armlet', 'unholy_bonus_damage'), activeBonus('berserkers_sabatons', 'unholy_bonus_damage'))
  bonusSpeed += Math.max(0, ...items.filter(i => i.key === 'solar_crest' && itemState(i, input).active)
    .map(i => value(i, 'target_attack_speed') * value(i, 'self_efficacy') / 100))
  attributes[1] += activeBonus('swift_blink', 'bonus_agi_active')
  bonusSpeed += activeBonus('mask_of_madness', 'berserk_bonus_attack_speed')
  // Endurance uses a flat attack-speed bonus despite its special-value key.
  bonusSpeed += Math.max(activeBonus('ancient_janggo', 'bonus_attack_speed_pct'), activeBonus('boots_of_bearing', 'bonus_attack_speed_pct'))
  bonusSpeed += best('assault', 'aura_attack_speed')
  baseDamagePct += Math.max(best('vladmir', 'damage_aura'), best('ristuls_devotion', 'damage_aura'))
  for (const item of items.filter(i => i.key === 'desolator')) {
    flatDamage += Math.max(0, Math.min(itemState(item, input).desolatorDamage, value(item, 'max_damage')))
  }

  const heroModel = heroModels[hero.key]
  const heroContext = createHeroContext(hero, items, input, attributes, heroModel)
  applyTalentAttributes(heroContext)
  heroModel?.prepareAttributes?.(heroContext)
  const heroEffects = { ...(heroModel?.resolve(heroContext) ?? {}) }
  // A removed dependency can turn a ratio into NaN/Infinity; retain a usable,
  // explicitly unranked estimate while its adapter awaits review.
  for (const [key, effect] of Object.entries(heroEffects)) {
    if (key === 'attackSpeedCap' && effect === Infinity) continue // Marci intentionally removes the cap.
    if (typeof effect === 'number' && !Number.isFinite(effect)) {
      delete heroEffects[key as keyof typeof heroEffects]
      warnings.push(`${hero.name}: ${key} could not be resolved; this ability effect is excluded.`)
    }
  }
  warnings.push(...heroContext.warnings)
  const talentEffects = genericTalentEffects(heroContext)
  flatDamage *= heroEffects.itemBonusFactor ?? 1
  bonusSpeed *= heroEffects.itemBonusFactor ?? 1
  flatDamage += (heroEffects.flatDamage ?? 0) + (talentEffects.flatDamage ?? 0)
  bonusSpeed += (heroEffects.bonusAttackSpeed ?? 0) + (talentEffects.bonusAttackSpeed ?? 0)
  baseDamagePct += heroEffects.baseDamagePct ?? 0
  damageFactor *= heroEffects.attackDamageFactor ?? 1
  spellAmp += (heroEffects.spellAmp ?? 0) + (talentEffects.spellAmp ?? 0)
  crits.push(...(heroEffects.crits ?? []))
  warnings.push(...(heroEffects.warnings ?? []))
  const attackHero = { ...hero, ranged: heroEffects.ranged ?? hero.ranged }
  for (const item of items) {
    const limitation = itemLimitation(item, attackHero, input)
    if (limitation) warnings.push(`${item.name}: ${limitation}`)
    if (item.key === 'phase_boots' && attackHero.ranged !== hero.ranged) flatDamage += value(item, attackHero.ranged ? 'bonus_damage_range' : 'bonus_damage_melee') - value(item, hero.ranged ? 'bonus_damage_range' : 'bonus_damage_melee')
  }

  if (hero.key === 'lina') {
    const rank = Math.min(input.fierySoul, basicRankLimit(level))
    const maxStacks = abilityValue(hero, 'lina_fiery_soul', 'fiery_soul_max_stacks')
    let stacks = Math.min(maxStacks, input.fieryStacks)
    if (input.linaFlameCloak && (has('ultimate_scepter') || input.scepterBlessing)) {
      if (combatRules(input.calculationContext?.patch).flameCloakFillsStacks) stacks = maxStacks
      spellAmp += abilityValue(hero, 'lina_flame_cloak', 'spell_amp')
    }
    if (input.linaSupercharge && input.shard && level >= 6) {
      stacks = hero.abilities.find(a => a.key === 'lina_laguna_blade')?.shardValues.supercharge_stacks?.[0] ?? maxStacks
    }
    const talent = input.linaSpeedTalent && level >= 20
      ? talentBonus(hero, 'lina_fiery_soul', 'fiery_soul_attack_speed_bonus', 'special_bonus_unique_lina_2') : 0
    if (rank > 0) bonusSpeed += stacks * (abilityValue(hero, 'lina_fiery_soul', 'fiery_soul_attack_speed_bonus', rank) + talent)
    const damageTalent = hero.talents.find(t => t.key === 'special_bonus_attack_damage_25' || t.key === 'special_bonus_attack_damage_30')
    if (input.linaDamageTalent && damageTalent && level >= talentLevel(hero, damageTalent.key)) flatDamage += damageTalent.values.value?.[0] ?? 0
    if (input.linaCritTalent && level >= 25) crits.push({ chance: 1, multiplier: talentBonus(hero, 'lina_slow_burn', 'target_crit_multiplier', 'special_bonus_unique_lina_crit_debuff') / 100 })
  }
  let itemPotency = (heroEffects.itemPotency ?? 1)
  if (hero.key === 'windrunner') {
    const rank = Math.min(input.focusFire, ultimateRankLimit(level))
    if (rank > 0 && hero.abilities.some(ability => ability.key === 'windrunner_focusfire')) {
      itemPotency = combatRules(input.calculationContext?.patch).focusFireItemPotency ?? 1
      bonusSpeed += abilityValue(hero, 'windrunner_focusfire', 'bonus_attack_speed', rank)
      const talent = input.focusTalent && level >= 20
        ? talentBonus(hero, 'windrunner_focusfire', 'focusfire_damage_reduction', 'special_bonus_unique_windranger_8') : 0
      damageFactor += (abilityValue(hero, 'windrunner_focusfire', 'focusfire_damage_reduction', rank) + talent) / 100
    }
  }
  const attributeDamage = (stats: number[]) => (hero.primary === 3 ? stats.reduce((sum, n) => sum + n, 0) * 0.45 : stats[hero.primary]) * (heroEffects.attributeDamageMultiplier ?? 1)
  // The website includes primary-attribute damage for standard heroes but omits
  // universal attribute damage. Raw base damage avoids mixing those conventions.
  const baseDamage = (hero.baseDamageMin + hero.baseDamageMax) / 2 + attributeDamage(attributes) + (heroEffects.baseDamageFlat ?? 0) + (talentEffects.baseDamageFlat ?? 0)
  const normalAttackDamage = baseDamage * (1 + baseDamagePct / 100) + flatDamage
  const attackDamage = (heroEffects.fixedAttackDamage ?? 0) + normalAttackDamage * (heroEffects.attackDamageScale ?? (heroEffects.fixedAttackDamage === undefined ? 1 : 0))
    + baseDamage * (1 + baseDamagePct / 100) * (heroEffects.baseDamageScale ?? 0)
  const uncappedAttackSpeed = ((hero.baseAttackSpeed + attributes[1]) * (1 + best('butterfly', 'bonus_attack_speed_pct') / 100) + bonusSpeed) * (heroEffects.attackSpeedMultiplier ?? 1)
  const attackSpeed = Math.max(heroEffects.attackSpeedFloor ?? 20, Math.min(heroEffects.attackSpeedCap ?? 700, uncappedAttackSpeed))
  const modeledBat = heroEffects.bat ?? hero.bat
  const effectiveBat = Number.isFinite(modeledBat) && modeledBat > 0 ? modeledBat : hero.bat
  if (effectiveBat !== modeledBat) warnings.push('Ability base attack time is unavailable; using the hero base attack time.')
  let attacksPerSecond = (heroEffects.fixedAttacksPerSecond ?? attackSpeed / (100 * effectiveBat)) * (heroEffects.attackRateMultiplier ?? 1) + (heroEffects.bonusAttacksPerSecond ?? 0)
  if (heroEffects.attackCycle) {
    const { attacks, pause } = heroEffects.attackCycle
    attacksPerSecond = attacks / (Math.max(0, attacks - 1) / attacksPerSecond + Math.max(0, pause))
  }
  const cooldownFactor = 1 - best('octarine_core', 'bonus_cooldown') / 100
  const baseAttacksPerSecond = attacksPerSecond
  if (heroEffects.extraAttacks) {
    const { interval, count = 1 } = heroEffects.extraAttacks
    attacksPerSecond += count * attacksPerSecond / Math.max(1, Math.ceil(interval * cooldownFactor * attacksPerSecond - 1e-9))
  }
  const irregularAttackTiming = heroEffects.irregularAttackTiming || heroEffects.extraAttacks
    || heroEffects.attackCycle || heroEffects.bonusAttacksPerSecond
  const itemProcRate = attacksPerSecond * (heroEffects.itemProcMultiplier ?? 1)
  const guaranteedProcRate = attacksPerSecond * (heroEffects.itemGuaranteedProcMultiplier ?? heroEffects.itemProcMultiplier ?? 1)
  const resolvedCrits = crits.map(crit => ({ ...crit, chance: crit.cooldown
    ? 1 / (Math.max(1, Math.ceil(crit.cooldown * cooldownFactor * attacksPerSecond - 1e-9)) - 1 + 1 / Math.max(1e-9, crit.chance))
    : crit.chance * (crit.item ? heroEffects.itemCritChanceMultiplier ?? 1 : 1) }))
  const critMultiplier = expectedCrit(resolvedCrits)
  // Corruption upgrades share a debuff; the separate Assault aura stacks with it.
  const corruption = Math.min(0, ...items.map(i => onHitValue(i, 'corruption_armor', itemPotency)))
  const assaultReduction = Math.min(0, ...items.filter(i => i.key === 'assault').map(i => value(i, 'aura_negative_armor')))
  const effectiveArmor = input.armor + corruption + assaultReduction + (heroEffects.armorDelta ?? 0)
  const physicalFactor = armorMultiplier(effectiveArmor)
  const ignoreChance = Math.max(0, Math.min(1, heroEffects.armorIgnoreChance ?? 0))
  const attackPhysicalFactor = (1 - ignoreChance) * physicalFactor + ignoreChance * armorMultiplier(effectiveArmor - (heroEffects.armorIgnored ?? 0))
  const rawAttackDps = attackDamage * damageFactor * critMultiplier * attacksPerSecond
  let physical = (heroEffects.attackDamageType ?? 'physical') === 'physical' ? rawAttackDps * attackPhysicalFactor : 0
  let pure = heroEffects.attackDamageType === 'pure' ? rawAttackDps : 0
  const radianceBurn = activeBonus('radiance', 'aura_damage')
  let magical = radianceBurn
  const procs = attackItemProcs(items, itemPotency)
  magical += itemProcRate * procs.pierceDamage
  // Remaining passives below do not stack with copies of the same item.
  const unique = [...new Map(items.map(i => [i.key, i])).values()]
  const lightning = procs.lightning
  if (lightning) {
    const cooldown = value(lightning, 'chain_cooldown')
    const irregularAttacks = irregularAttackTiming || (heroEffects.itemProcMultiplier ?? 1) !== 1
    if (cooldown > 0 && irregularAttacks) warnings.push('Chain Lightning with clustered or modified attack procs needs event-timing validation; ranking is withheld.')
    magical += cooldownProcRate(itemProcRate, onHitValue(lightning, 'chain_chance', itemPotency) / 100, cooldown) * value(lightning, 'chain_damage')
  }
  const manaBurn = Math.max(0, ...unique.filter(i => ['diffusal_blade', 'disperser'].includes(i.key)).map(i => Math.min(targetMana(input).current, onHitValue(i, 'feedback_mana_burn', itemPotency)) * value(i, 'damage_per_burn')))
  if (input.replenishingMana) physical += manaBurn * guaranteedProcRate * physicalFactor
  const poison = unique.filter(i => ['witch_blade', 'devastator'].includes(i.key)).sort((a, b) => Number(b.key === 'devastator') - Number(a.key === 'devastator'))[0]
  if (poison && guaranteedProcRate > 0) {
    const cdr = best('octarine_core', 'bonus_cooldown') / 100
    // Both poison items use their item cooldown; Parasma retains an unused legacy field.
    const cooldown = value(poison, 'AbilityCooldown') * (1 - cdr) * (1 - (heroEffects.itemCooldownReduction ?? 0))
    // A flurry's average rate does not locate the first attack after poison is ready.
    if (cooldown > 0 && irregularAttackTiming) warnings.push(`${poison.name}: poison cooldown with clustered attacks needs event-timing validation; ranking is withheld.`)
    const interval = Math.ceil(cooldown * guaranteedProcRate - 1e-9) / guaranteedProcRate
    magical += attributes[2] * value(poison, 'int_damage_multiplier') * Math.min(1, value(poison, 'slow_duration') / interval)
  }
  const mageSlayer = unique.find(i => i.key === 'mage_slayer')
  if (mageSlayer) {
    const damage = value(mageSlayer, 'dps') * Math.min(1, value(mageSlayer, 'duration') * guaranteedProcRate)
    if (combatRules(input.calculationContext?.patch).mageSlayerPhysical) physical += damage * physicalFactor
    else magical += damage
  }
  const venom = unique.find(i => i.key === 'orb_of_venom')
  if (venom) magical += value(venom, 'damage') * Math.min(1, value(venom, 'poison_duration') * guaranteedProcRate)
  const hydra = unique.find(i => i.key === 'hydras_breath')
  const hydraBurn = hydra ? targetHealth(input).maximum * value(hydra, 'poison_damage_per_second') / 100
    * Math.min(1, value(hydra, 'poison_duration') * guaranteedProcRate) : 0
  magical += hydraBurn
  const vulnerability = best('bloodstone', 'aura_spell_vulnerability')
  const magicMitigation = 1 - Math.min(100, input.resistance + (heroEffects.resistanceDelta ?? 0)) / 100
  const incomingSpellFactor = (1 + vulnerability / 100) * (heroEffects.spellDamageMultiplier ?? 1)
  const spellFactor = (1 + spellAmp / 100) * incomingSpellFactor
  const magicalFactor = spellFactor * magicMitigation
  magical *= magicalFactor
  let continuousDps = radianceBurn * magicalFactor
  let continuousSpellDps = continuousDps
  const burstWarnings: string[] = []
  if (lightning && attacksPerSecond * value(lightning, 'chain_cooldown') > 1 + 1e-9) burstWarnings.push('Chain Lightning cooldown is included in sustained DPS; short-window proc timing still needs burst validation.')
  if (irregularAttackTiming) burstWarnings.push(heroEffects.attackCycle ? 'Flurry timing needs discrete burst validation.' : 'Extra-attack timing needs discrete burst validation.')
  if (crits.some(crit => crit.cooldown)) burstWarnings.push('Cooldown-based critical strike timing needs burst validation.')
  let spellDps = magical
  if (heroEffects.attackDamageType === 'magical') magical += rawAttackDps * magicMitigation
  for (const packet of heroEffects.packets ?? []) {
    const attackRate = packet.useBaseAttackRate ? baseAttacksPerSecond : attacksPerSecond
    const chance = Math.max(0, Math.min(1, packet.chance ?? 1))
    let rate = chance === 0 ? 0 : packet.cooldown && packet.cooldown > 0
      ? attackRate / (Math.max(1, Math.ceil(packet.cooldown * (packet.cooldownUnaffectedByReduction ? 1 : cooldownFactor) * attackRate - 1e-9)) - 1 + 1 / chance) : attackRate * chance
    if (packet.excludeCooldown !== undefined) rate *= 1 - 1 / Math.max(1, Math.ceil(packet.excludeCooldown * cooldownFactor * attackRate - 1e-9))
    const factor = packet.duration !== undefined ? Math.min(1, rate * packet.duration) : packet.rate === 'attack' ? rate : 1
    let damage = (packet.amount + attackDamage * (packet.attackDamagePct ?? 0) / 100 + baseDamage * (1 + baseDamagePct / 100) * (packet.baseDamagePct ?? 0) / 100) * factor
    if (packet.crittable) damage *= expectedCrit([
      ...resolvedCrits.map(crit => ({ ...crit, chance: crit.chance * (crit.item ? packet.itemCritChanceMultiplier ?? 1 : packet.heroCritChanceMultiplier ?? 1) })),
      ...(packet.criticalMultiplierFloor === undefined ? [] : [{ chance: 1, multiplier: packet.criticalMultiplierFloor }]),
    ])
    if (packet.attackDamageModifiers) damage *= damageFactor
    if (packet.spellAmplified) damage *= spellFactor
    if (packet.type === 'physical') {
      damage *= armorMultiplier(effectiveArmor - (packet.armorIgnored ?? 0))
      physical += damage
    }
    else if (packet.type === 'magical') {
      damage *= magicMitigation
      magical += damage
    }
    else pure += damage
    if (packet.rate === 'second' && packet.duration === undefined) {
      continuousDps += damage
      if (packet.spellAmplified) continuousSpellDps += damage
    }
    if (damage > 1e-9 && (packet.cooldown || packet.excludeCooldown !== undefined || packet.duration !== undefined)) burstWarnings.push(`${packet.source}: attack-triggered cooldown or damage-over-time timing needs burst validation.`)
    if (packet.spellAmplified) spellDps += damage
  }
  const allDamageMultiplier = heroEffects.allDamageMultiplier ?? 1
  physical *= allDamageMultiplier
  magical *= allDamageMultiplier
  pure *= allDamageMultiplier
  continuousDps *= allDamageMultiplier
  let echoDps = 0
  let continuousEchoDps = 0
  if (heroEffects.damageEcho) {
    const echo = (heroEffects.damageEcho.spellOnly ? spellDps * allDamageMultiplier : physical + magical + pure) * heroEffects.damageEcho.pct / 100
    if (heroEffects.damageEcho.type === 'magical') magical += echo * magicMitigation
    else if (heroEffects.damageEcho.type === 'physical') physical += echo * physicalFactor
    else pure += echo
    echoDps = echo * (heroEffects.damageEcho.type === 'magical' ? magicMitigation : heroEffects.damageEcho.type === 'physical' ? physicalFactor : 1)
    const continuousEcho = (heroEffects.damageEcho.spellOnly ? continuousSpellDps * allDamageMultiplier : continuousDps) * heroEffects.damageEcho.pct / 100
    continuousEchoDps = continuousEcho * (heroEffects.damageEcho.type === 'magical' ? magicMitigation : heroEffects.damageEcho.type === 'physical' ? physicalFactor : 1)
    continuousDps += continuousEchoDps
  }
  return { dps: physical + magical + pure, physical, magical, pure, effectiveBat, ranged: attackHero.ranged, radianceBurn: radianceBurn * magicalFactor * allDamageMultiplier, hydraBurn: hydraBurn * magicalFactor * allDamageMultiplier, attributes, attackDamage,
    attackSpeed, uncappedAttackSpeed, attacksPerSecond, critMultiplier, effectiveArmor, spellFactor, incomingSpellFactor, magicMitigation, continuousDps, echoDps, continuousEchoDps, allDamageMultiplier, damageEcho: heroEffects.damageEcho, burstWarnings,
    warnings: [...new Set(warnings)] }
}

export interface Purchase {
  upgrade?: 'shard'
  item: Item
  cost: number
  consumed: Item[]
  inventory: Item[]
  result: Result
  delta: number
  efficiency: number
}

// Search recipe branches and consume owned components once, including subcomponents.
export function purchasePlan(item: Item, inventory: Item[], catalog: Item[]): { cost: number; consumed: Item[]; inventory: Item[] } {
  const lookup = new Map(catalog.map(i => [i.key, i]))
  function component(key: string, available: Item[], ancestors: Set<string>): { available: Item[]; consumed: Item[] } {
    const index = available.findIndex(i => i.key === key)
    if (index >= 0) return { available: available.filter((_, n) => n !== index), consumed: [available[index]] }
    const part = lookup.get(key)
    if (!part || ancestors.has(key)) return { available, consumed: [] }
    return recipe(part, available, new Set([...ancestors, key]))
  }
  function recipe(target: Item, available: Item[], ancestors: Set<string>): { available: Item[]; consumed: Item[] } {
    let best = { available, consumed: [] as Item[] }
    for (const branch of target.recipes) {
      let remaining = available
      const consumed: Item[] = []
      for (const key of branch) {
        const next = component(key, remaining, ancestors)
        remaining = next.available
        consumed.push(...next.consumed)
      }
      if (consumed.reduce((s, i) => s + i.cost, 0) > best.consumed.reduce((s, i) => s + i.cost, 0)) best = { available: remaining, consumed }
    }
    return best
  }
  const plan = recipe(item, inventory, new Set([item.key]))
  return { cost: Math.max(0, item.cost - plan.consumed.reduce((sum, i) => sum + i.cost, 0)),
    consumed: plan.consumed, inventory: [...plan.available, item] }
}

export function rankPurchases(hero: Hero, inventory: Item[], settings: Settings, catalog: Item[]): Purchase[] {
  const baseline = calculate(hero, inventory, settings)
  if (baseline.warnings.length) return []
  return catalog.flatMap(item => {
    if (item.key === 'ultimate_scepter_2' || (item.key === 'aghanims_shard' && settings.shard)) return []
    const upgrade = item.key === 'aghanims_shard' ? 'shard' as const : undefined
    const plan = upgrade ? { cost: item.cost, consumed: [], inventory } : purchasePlan(equipItem(item, settings), inventory, catalog)
    if (plan.inventory.length > 6) return []
    const result = calculate(hero, plan.inventory, purchaseSettings({ upgrade }, settings))
    if (result.warnings.length) return []
    const delta = result.dps - baseline.dps
    return [{ ...plan, upgrade, item, result, delta, efficiency: plan.cost > 0 ? delta * 1000 / plan.cost : Math.abs(delta) > 1e-9 ? Math.sign(delta) * Infinity : 0 }]
  }).sort((a, b) => b.efficiency - a.efficiency || b.delta - a.delta || a.item.name.localeCompare(b.item.name))
}

export function purchaseSettings(purchase: Pick<Purchase, 'upgrade'>, settings: Settings): Settings {
  return purchase.upgrade === 'shard' ? { ...settings, shard: true } : settings
}
