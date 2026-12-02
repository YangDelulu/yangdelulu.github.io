import type { Hero, Item, Settings } from './model'
import { heroModels } from './heroes/index'
import { targetHealth, targetMana } from './target'
import { combatRules } from './combatRules'

export type HeroState = Record<string, number | boolean>
export interface HeroControl {
  key: string
  label: string
  type: 'rank' | 'toggle' | 'number' | 'choice'
  options?: { value: number; label: string }[]
  ability?: string
  default?: number | boolean
  min?: number
  max?: number
  step?: number
  requires?: 'scepter' | 'shard'
  note?: string
  unlockLevels?: number[]
}
export interface HeroContext {
  hero: Hero
  items: Item[]
  settings: Settings
  level: number
  state: HeroState
  attributes: number[]
  maxHealth: number
  targetMaxHealth: number
  targetCurrentHealth: number
  targetMissingHealth: number
  targetMaxMana: number
  targetCurrentMana: number
  targetMissingMana: number
  maxMana: number
  movementSpeed: number
  speedWithBonusPercent: (percent: number) => number
  warnings: string[]
  baseAttributes: number[]
  scepter: boolean
  shard: boolean
  rank: (ability: string) => number
  on: (key: string, fallback?: boolean) => boolean
  n: (key: string, fallback?: number) => number
  v: (ability: string, field: string, rank?: number) => number
  talent: (key: string) => boolean
}
export interface HeroDamagePacket {
  source: string
  type: 'physical' | 'magical' | 'pure'
  rate: 'attack' | 'second'
  amount: number
  crittable?: boolean
  attackDamageModifiers?: boolean
  spellAmplified?: boolean
  cooldown?: number
  chance?: number
  cooldownUnaffectedByReduction?: boolean
  itemCritChanceMultiplier?: number
  heroCritChanceMultiplier?: number
  criticalMultiplierFloor?: number
  useBaseAttackRate?: boolean
  excludeCooldown?: number
  duration?: number
  attackDamagePct?: number
  baseDamagePct?: number
  armorIgnored?: number
}
export interface HeroEffects {
  flatDamage?: number
  baseDamageFlat?: number
  fixedAttackDamage?: number
  attackDamageScale?: number
  baseDamageScale?: number
  baseDamagePct?: number
  attackDamageFactor?: number
  bonusAttackSpeed?: number
  bat?: number
  attackSpeedFloor?: number
  attackSpeedCap?: number
  attackSpeedMultiplier?: number
  ranged?: boolean
  crits?: { chance: number; multiplier: number; minMultiplier?: number; cooldown?: number }[]
  armorDelta?: number
  resistanceDelta?: number
  spellAmp?: number
  spellDamageMultiplier?: number
  itemCooldownReduction?: number
  packets?: HeroDamagePacket[]
  attackRateMultiplier?: number
  // Additional attack streams cannot use evenly spaced cooldown/burst timing.
  irregularAttackTiming?: boolean
  bonusAttacksPerSecond?: number
  extraAttacks?: { interval: number; count?: number }
  allDamageMultiplier?: number
  attackCycle?: { attacks: number; pause: number }
  itemBonusFactor?: number
  damageEcho?: { type: 'physical' | 'magical' | 'pure'; pct: number; spellOnly?: boolean }
  itemPotency?: number
  itemProcMultiplier?: number
  itemCritChanceMultiplier?: number
  itemGuaranteedProcMultiplier?: number
  armorIgnoreChance?: number
  armorIgnored?: number
  fixedAttacksPerSecond?: number
  attackDamageType?: 'physical' | 'magical' | 'pure'
  attributeDamageMultiplier?: number
  warnings?: string[]
}
type AbilityCoverage = Record<string, { status: 'modeled' | 'outside-scope' | 'conditional-unverified'; reason?: string }>

export function abilityCoverage(hero: Hero, model: HeroModel | undefined = heroModels[hero.key]) {
  return typeof model?.coverage === 'function' ? model.coverage(hero) : model?.coverage ?? {}
}

export interface HeroModel {
  controls: HeroControl[]
  prepareAttributes?: (ctx: HeroContext) => void
  resolve: (ctx: HeroContext) => HeroEffects
  notes?: string[]
  coverage?: AbilityCoverage | ((hero: Hero) => AbilityCoverage)
}

export function rankLimit(hero: Hero, abilityKey: string, level: number, control: HeroControl | undefined = heroModels[hero.key]?.controls.find(c => c.type === 'rank' && (c.key === abilityKey || c.ability === abilityKey))): number {
  const ability = hero.abilities.find(a => a.key === abilityKey)
  if (!ability) return 0
  if (control?.unlockLevels) return Math.min(control.max ?? control.unlockLevels.length, control.unlockLevels.filter(n => level >= n).length)
  const meta = ability as typeof ability & { maxLevel?: number; requiredLevel?: number; levelsBetweenUpgrades?: number; type?: number; innate?: boolean }
  const maximum = control?.max ?? meta?.maxLevel ?? (meta?.type === 1 ? 3 : 4)
  const start = meta?.requiredLevel ?? (meta?.type === 1 ? 6 : 1)
  const interval = meta?.levelsBetweenUpgrades ?? (meta?.type === 1 ? 6 : 2)
  return Math.max(0, Math.min(maximum, 1 + Math.floor((level - start) / Math.max(1, interval))))
}

export function heroControls(hero: Hero, model: HeroModel | undefined = heroModels[hero.key]): HeroControl[] {
  const controls = (model?.controls ?? []).filter(control => control.key.startsWith('special_bonus_')
    ? hero.talents.some(t => t.key === control.key)
    : (!control.ability && control.type !== 'rank') || hero.abilities.some(a => a.key === (control.ability ?? control.key)))
  for (const [index, talent] of hero.talents.entries()) {
    if (controls.some(c => c.key === talent.key)) continue
    controls.push({ key: talent.key, label: talent.name, type: 'toggle', default: false, min: talentLevel(hero, talent.key, index), note: 'Only effects on the selected attack scenario contribute.' })
  }
  return controls
}

export function talentLevel(hero: Hero, key: string, index = hero.talents.findIndex(t => t.key === key)): number {
  const talent = hero.talents[index] as (Hero['talents'][number] & { unlockLevel?: number }) | undefined
  return talent?.unlockLevel ?? [10, 15, 20, 25][Math.floor(Math.max(0, index) / 2)] ?? 25
}

export function talentEnabled(hero: Hero, key: string, settings: Settings): boolean {
  return hero.talents.some(t => t.key === key) && settings.level >= talentLevel(hero, key) && Boolean(settings.heroState?.[key])
}

export function createHeroContext(hero: Hero, items: Item[], settings: Settings, attributes: number[], model: HeroModel | undefined = heroModels[hero.key]): HeroContext {
  const level = Math.min(30, Math.max(1, Math.floor(settings.level)))
  const state = settings.heroState ?? {}
  const warnings: string[] = []
  const controls = new Map((model?.controls ?? []).map(control => [control.key, control]))
  const scepter = settings.scepterBlessing || items.some(item => item.key === 'ultimate_scepter')
  const shard = settings.shard || items.some(item => item.key === 'aghanims_shard')
  const available = (control?: HeroControl) => (!control?.requires || (control.requires === 'scepter' ? scepter : shard))
    && (control?.type !== 'toggle' || level >= (control.min ?? 1))
    && level >= (control?.unlockLevels?.[0] ?? 1)
  const n = (key: string, fallback = 0): number => {
    const control = controls.get(key)
    if (!available(control)) return 0
    const selected = state[key] ?? control?.default ?? fallback
    const numeric = typeof selected === 'number' && Number.isFinite(selected) ? selected : fallback
    return Math.max(control?.min ?? -Infinity, Math.min(control?.max ?? Infinity, numeric))
  }
  const on = (key: string, fallback = false) => available(controls.get(key)) && Boolean(state[key] ?? controls.get(key)?.default ?? fallback)
  const rank = (key: string) => {
    const ability = hero.abilities.find(a => a.key === key)
    const control = controls.get(key) ?? [...controls.values()].find(c => c.ability === key && c.type === 'rank')
    if ((ability?.grantedByScepter && !scepter) || (ability?.grantedByShard && !shard)) return 0
    const automatic = ability?.innate || ability?.grantedByScepter || ability?.grantedByShard ? 1 : 0
    return available(control) ? Math.max(0, Math.min(rankLimit(hero, key, level, control), Math.floor(n(control?.key ?? key, automatic)))) : 0
  }
  const talent = (key: string) => hero.talents.some(t => t.key === key) && level >= talentLevel(hero, key) && on(key)
  const talentStat = (prefix: string) => hero.talents.filter(entry => entry.key.startsWith(prefix) && /^\d/.test(entry.key.slice(prefix.length)) && talent(entry.key)).reduce((sum, entry) => sum + (entry.values.value?.[0] ?? 0), 0)
  const v = (key: string, field: string, selectedRank?: number) => {
    const ability = hero.abilities.find(a => a.key === key)
    const effectiveRank = selectedRank ?? rank(key)
    if (effectiveRank <= 0 || (ability?.grantedByScepter && !scepter) || (ability?.grantedByShard && !shard)) return 0
    if (!ability || (!(field in ability.values) && !(field in (ability.rawValues ?? {})))) {
      warnings.push(`${hero.name}: ${key}.${field} is missing from the snapshot; this effect needs review.`)
      return 0
    }
    const raw = ability.rawValues?.[field]
    const meta = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
    let index = effectiveRank - 1
    if (selectedRank === undefined && typeof meta.levelkey === 'string' && ['quaslevel', 'wexlevel', 'exortlevel'].includes(meta.levelkey)) {
      index = Math.max(0, rank(`invoker_${meta.levelkey.replace('level', '')}`) - 1)
    }
    const values = ability.values[field] ?? []
    let result = values[Math.min(index, values.length - 1)] ?? 0
    if (typeof meta.hero_levelup === 'string' || typeof meta.hero_levelup === 'number') {
      const amount = Number(String(meta.hero_levelup).replace('+', ''))
      if (Number.isFinite(amount)) result += amount * Math.floor(level / Math.max(1, Number(meta.levelup_interval ?? 1)))
    }
    const apply = (expression: unknown): boolean => {
      if (typeof expression !== 'string' && typeof expression !== 'number') return false
      const parts = String(expression).trim().split(/\s+/)
      const part = parts[Math.min(index, parts.length - 1)]
      const amount = Number(part.replace(/[=%+]/g, ''))
      if (!Number.isFinite(amount)) return false
      if (part.endsWith('%')) result *= 1 + amount / 100
      else if (part.startsWith('+') || part.startsWith('-')) result += amount
      else result = amount
      return true
    }
    for (const upgrade of ['scepter', 'shard'] as const) {
      if (!(upgrade === 'scepter' ? scepter : shard)) continue
      const expressions = Object.entries(meta).filter(([name]) => name === `special_bonus_${upgrade}`
        || name === `special_bonus_${upgrade}_${n(`invoker_${upgrade}_orb`, 2) + 1}`)
      for (const [, expression] of expressions) apply(expression)
      // Old snapshots have upgrade-only fields without raw operation metadata.
      if (!expressions.length && !values.length) {
        const upgraded = upgrade === 'scepter' ? ability.scepterValues?.[field] : ability.shardValues[field]
        if (upgraded?.length) result = upgraded[Math.min(index, upgraded.length - 1)]
      }
    }
    for (const bonus of ability.bonuses[field] ?? []) {
      if (!talent(bonus.name)) continue
      if (apply(meta[bonus.name])) continue
      if (bonus.operation === 1) result *= bonus.value
      else if (bonus.operation === 2) result -= bonus.value
      else if (bonus.operation === 5) result = bonus.value
      else result += bonus.value
    }
    return result
  }
  const rules = combatRules(settings.calculationContext?.patch)
  return { hero, items, settings, level, state, attributes, warnings,
    targetMaxHealth: targetHealth(settings).maximum,
    targetCurrentHealth: targetHealth(settings).current,
    targetMissingHealth: targetHealth(settings).missing,
    targetMaxMana: targetMana(settings).maximum,
    targetCurrentMana: targetMana(settings).current,
    targetMissingMana: targetMana(settings).missing,
    get maxHealth() { return (hero.baseHealth ?? rules.baseHeroHealth) + attributes[0] * rules.healthPerStrength + talentStat('special_bonus_hp_') + items.reduce((sum, item) => sum + (item.values.bonus_health?.[0] ?? 0) + (item.values.bonus_hp?.[0] ?? 0), 0) },
    get maxMana() { return (hero.baseMana ?? 75) + attributes[2] * 12 + talentStat('special_bonus_mp_') + items.reduce((sum, item) => sum + (item.values.bonus_mana?.[0] ?? 0), 0) },
    get movementSpeed() { return itemMovementSpeed(hero, items, settings) },
    speedWithBonusPercent: percent => itemMovementSpeed(hero, items, settings, percent),
    baseAttributes: hero.attributes.map((base, i) => base + hero.gains[i] * (level - 1)), scepter, shard, rank, on, n, v, talent }
}

// Only movement buffs that can remain active while attacking are included.
export function itemMovementSpeed(hero: Hero, items: Item[], settings: Settings, heroBonusPercent = 0): number {
  const get = (item: Item, field: string) => item.values[field]?.[0] ?? 0
  const active = (item: Item) => (item.state ?? settings.itemStates[item.key])?.active ?? true
  const boots = new Set(['boots', 'power_treads', 'phase_boots', 'berserkers_sabatons', 'arcane_boots', 'guardian_greaves', 'tranquil_boots', 'boots_of_bearing', 'travel_boots', 'travel_boots_2'])
  const best = (keys: string[], field: string, enabled = false) => Math.max(0, ...items.filter(item => keys.includes(item.key) && (!enabled || active(item))).map(item => get(item, field)))
  const bootSpeed = Math.max(0, ...items.filter(item => boots.has(item.key)).map(item =>
    get(item, hero.ranged ? 'bonus_movement_speed_ranged' : 'bonus_movement_speed_melee')
      + get(item, 'bonus_movement_speed') + get(item, 'bonus_movement')))
  const flat = bootSpeed + best(['wind_lace'], 'movement_speed') + best(['cyclone', 'wind_waker'], 'bonus_movement_speed')
    + best(['solar_crest'], 'self_movement_speed') + best(['ancient_janggo', 'boots_of_bearing'], 'aura_movement_speed')
  const yasha = Math.max(best(['yasha', 'sange_and_yasha', 'yasha_and_kaya'], 'movement_speed_percent_bonus'), best(['manta'], 'bonus_movement_speed'))
  const selfShine = Math.max(0, ...items.filter(item => item.key === 'solar_crest' && active(item))
    .map(item => get(item, 'target_movement_speed') * get(item, 'self_efficacy') / 100))
  const oath = best(['berserkers_sabatons'], hero.ranged ? 'phase_movement_speed_range' : 'phase_movement_speed', true)
  const percent = yasha + selfShine + oath + best(['mask_of_madness'], hero.ranged ? 'berserk_bonus_movement_speed' : 'berserk_bonus_movement_speed_melee', true)
    + best(['ancient_janggo', 'boots_of_bearing'], 'bonus_movement_speed_pct', true) + best(['swift_blink'], 'bonus_movement', true)
  return Math.min(550, ((hero.baseMovementSpeed ?? 300) + flat) * (1 + (percent + heroBonusPercent) / 100))
}

export function genericTalentEffects(ctx: HeroContext): HeroEffects {
  const effects: HeroEffects = { flatDamage: 0, bonusAttackSpeed: 0, spellAmp: 0 }
  for (const talent of ctx.hero.talents) {
    if (!ctx.talent(talent.key)) continue
    const amount = talent.values.value?.[0] ?? 0
    if (/^special_bonus_attack_damage_/.test(talent.key)) effects.flatDamage! += amount
    else if (/^special_bonus_attack_speed_/.test(talent.key)) effects.bonusAttackSpeed! += amount
    else if (/^special_bonus_spell_amplify_/.test(talent.key)) effects.spellAmp! += amount
    else if (/^special_bonus_attack_base_damage_/.test(talent.key)) effects.baseDamageFlat = (effects.baseDamageFlat ?? 0) + amount
  }
  return effects
}

export function applyTalentAttributes(ctx: HeroContext): void {
  for (const talent of ctx.hero.talents) {
    if (!ctx.talent(talent.key)) continue
    const amount = talent.values.value?.[0] ?? 0
    for (const [index, name] of ['strength', 'agility', 'intelligence'].entries()) {
      if (talent.key.startsWith(`special_bonus_${name}_`) || talent.key.startsWith('special_bonus_all_stats_')) ctx.attributes[index] += amount
    }
  }
}
