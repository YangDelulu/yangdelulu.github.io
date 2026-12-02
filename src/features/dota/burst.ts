import { abilityValue, basicRankLimit, calculate, itemState, purchaseSettings, talentBonus, ultimateRankLimit, value } from './model'
import type { Hero, Item, Purchase, Settings } from './model'
import { heroSpentAttributePoints } from './attributeSkills'
import { recommendedBurstWindow } from './burstWindow'
import { scheduleBurstCasts } from './burstSchedule'
import { talentSelected, secondTalentLevel } from './talentSelection'
import { talentLevel } from './heroEngine'
import { calculateHeroBurst } from './heroBurst'
import { normalSkillPoints } from './progressionRules'
import { orderedSkillKeys } from './skillOrder'
import { attackPoison } from './attackPoison'
import { targetHealth } from './target'
import { attackItemProcs } from './attackItemProcs'

export const linaSpells = ['lina_dragon_slave', 'lina_light_strike_array', 'lina_laguna_blade'] as const
export type LinaSpell = typeof linaSpells[number]
export const linaSpellOrder = (hero: Hero, burst: BurstSettings) => orderedSkillKeys(hero, linaSpells, burst.order) as LinaSpell[]
export interface BurstSettings {
  window: number | null
  distance: number
  order: string[]
  ranks: Partial<Record<string, number>>
  disabled: Partial<Record<string, boolean>>
  params?: Record<string, number>
  lsaTalent: boolean
  burnTalent: boolean
  dragonCooldownTalent: boolean
  lagunaCooldownTalent: boolean
}
export const burstDefaults: BurstSettings = {
  window: null, distance: 300, order: [], ranks: {}, disabled: {}, lsaTalent: false, burnTalent: false, dragonCooldownTalent: false, lagunaCooldownTalent: false,
}
export interface BurstEvent {
  id?: number
  time: number
  source: string
  damage: number
  kind: 'spell' | 'burn' | 'attack' | 'item'
}
export interface BurstResult {
  window: number
  windowReason: string
  defaultWindow: number
  total: number
  spells: number
  attacks: number
  items: number
  attackCount: number
  mana: number
  events: BurstEvent[]
  warnings: string[]
  notes: string[]
}

export function linaRanks(hero: Hero, settings: Settings, burst: BurstSettings) {
  const level = settings.level
  let remaining = normalSkillPoints(hero, level) - heroSpentAttributePoints(hero, level, settings.attributePoints)
    - Math.min(settings.fierySoul, basicRankLimit(level))
  const ranks = {} as Record<LinaSpell, number>
  for (const key of linaSpells) {
    if (!hero.abilities.some(a => a.key === key)) { ranks[key] = 0; continue }
    if (burst.ranks[key] !== undefined) {
      ranks[key] = Math.max(0, Math.min(Math.floor(burst.ranks[key]), key === 'lina_laguna_blade' ? ultimateRankLimit(level) : basicRankLimit(level)))
      remaining -= ranks[key]
    }
  }
  const overBudget = remaining < 0
  for (const key of ['lina_laguna_blade', 'lina_dragon_slave', 'lina_light_strike_array'] as const) {
    if (ranks[key] === undefined) {
      ranks[key] = Math.max(0, Math.min(remaining, key === 'lina_laguna_blade' ? ultimateRankLimit(level) : basicRankLimit(level)))
      remaining -= ranks[key]
    }
  }
  return { ranks, overBudget }
}

// These effects need discrete trigger/tick/active rules before short-window ranking.
export const pendingItems: Record<string, string> = {
  bloodslinger: 'grenade travel and damage ticks', caduceus: 'Empower Spell', starforge: 'Meteor Hammer and Celestial Flare',
  witch_blade: 'poison timing', devastator: 'poison and active timing', mage_slayer: 'damage-over-time timing',
  orb_of_venom: 'poison timing', ethereal_blade: 'Ether Blast and ethereal timing',
  orchid: 'Soul Burn', bloodthorn: 'Soul Rend', refresher: 'Refresher casts',
  hurricane_pike: 'Hurricane Thrust attacks', invis_sword: 'invisibility-breaking damage',
  silver_edge: 'invisibility-breaking damage', phylactery: 'Empower Spell', khanda: 'Empower Spell',
  shivas_guard: 'Arctic Blast', overwhelming_blink: 'Overwhelming Blink', gungir: 'Chain Lightning',
  meteor_hammer: 'Meteor Hammer', urn_of_shadows: 'Soul Release', spirit_vessel: 'Soul Release',
  essence_distiller: 'Soul Release', veil_of_discord: 'Spell Weakness',
  cyclone: 'Cyclone damage and invulnerability', wind_waker: 'Cyclone damage and invulnerability',
}

/** Cast the opening combo, then recast when ready and attack between casts. Damage at exactly the cutoff belongs to the next window. */
export function calculateBurst(hero: Hero, items: Item[], settings: Settings, input: BurstSettings): BurstResult {
  const burst = { ...input, window: input.window === null ? 3 : Math.max(0.1, Math.min(120, Number.isFinite(input.window) ? input.window : 3)), distance: Math.max(0, Math.min(600, input.distance)) }
  const result: BurstResult = { window: burst.window, windowReason: 'Manual window', defaultWindow: 3, total: 0, spells: 0, attacks: 0, items: 0, attackCount: 0, mana: 0, events: [], warnings: [], notes: [] }
  if (hero.key !== 'lina') return calculateHeroBurst(hero, items, settings, input)
  const baseline = calculate(hero, items, settings)
  result.warnings.push(...baseline.warnings, ...baseline.burstWarnings)
  for (const item of items) if (pendingItems[item.key]) result.warnings.push(`${item.name}: ${pendingItems[item.key]} is not modeled for burst yet.`)
  if (hero.attackPoint === undefined || !hero.projectileSpeed) result.warnings.push('Attack timing is missing from this snapshot.')
  const { ranks, overBudget } = linaRanks(hero, settings, burst)
  if (overBudget) result.warnings.push('Selected ability ranks and attributes exceed the available skill points. Talents use separate points.')
  for (const tier of [10, 15, 20, 25]) {
    const selected = hero.talents.filter(talent => talentLevel(hero, talent.key) === tier && talentSelected(hero, settings, burst, talent.key))
    if (settings.level >= tier && settings.level < secondTalentLevel(tier) && selected.length > 1) result.warnings.push(`Choose one level-${tier} talent until level ${secondTalentLevel(tier)}.`)
  }
  const order = linaSpellOrder(hero, burst).filter(key => ranks[key] > 0 && !burst.disabled[key])
  if (order.length && items.some(i => i.key === 'mask_of_madness' && itemState(i, settings).active)) result.warnings.push('Active Mask of Madness silences Lina. Turn Berserk off to compare this spell combo.')
  const unique = [...new Map(items.map(i => [i.key, i])).values()]
  const procs = attackItemProcs(items)
  const best = (field: string) => Math.max(0, ...items.map(i => value(i, field)))
  const spellValue = (key: LinaSpell, field: string) => abilityValue(hero, key, field, ranks[key])
  const burnDuration = abilityValue(hero, 'lina_slow_burn', 'burn_duration')
    + (burst.burnTalent && settings.level >= 25 ? talentBonus(hero, 'lina_slow_burn', 'burn_duration', 'special_bonus_unique_lina_7') : 0)
  const burnPct = abilityValue(hero, 'lina_slow_burn', 'burn_damage_pct')
    + (burst.burnTalent && settings.level >= 25 ? talentBonus(hero, 'lina_slow_burn', 'burn_damage_pct', 'special_bonus_unique_lina_7') : 0)
  const castFactor = Math.max(0, 1 - best('cast_speed_pct') / 100)
  let castEnd = 0
  const combo = order.map(key => {
    const ability = hero.abilities.find(a => a.key === key)!
    const point = ability.values.AbilityCastPoint?.[0]
    if (point === undefined) result.warnings.push(`${ability.name}: cast timing is missing.`)
    castEnd += (point ?? 0) * castFactor
    const delay = key === 'lina_dragon_slave' ? burst.distance / spellValue(key, 'dragon_slave_speed')
      : key === 'lina_light_strike_array' ? spellValue(key, 'light_strike_array_delay_time') : spellValue(key, 'damage_delay')
    const impact = point === undefined ? undefined : castEnd + delay
    const cooldownTalent = key === 'lina_dragon_slave' && burst.dragonCooldownTalent && settings.level >= 10 ? 'special_bonus_unique_lina_1'
      : key === 'lina_laguna_blade' && burst.lagunaCooldownTalent && settings.level >= 20 ? 'special_bonus_unique_lina_6' : undefined
    const reduction = cooldownTalent ? talentBonus(hero, key, 'AbilityCooldown', cooldownTalent) : 0
    if (!spellValue(key, 'AbilityCooldown')) result.warnings.push(`${ability.name}: cooldown is missing; recasts are not modeled.`)
    return { key, ability, castTime: (point ?? 0) * castFactor, delay, impact,
      cooldown: Math.max(0, spellValue(key, 'AbilityCooldown') - reduction) * (1 - best('bonus_cooldown') / 100) }
  })
  const recommendation = recommendedBurstWindow(combo)
  result.defaultWindow = recommendation.window
  result.windowReason = recommendation.reason
  if (input.window === null) {
    burst.window = recommendation.window
    result.window = burst.window
  }
  const dagons = unique.filter(i => /^dagon(?:_[2-5])?$/.test(i.key) && itemState(i, settings).active)
  if (dagons.length > 1) result.warnings.push('Multiple Dagon actives need shared-cooldown validation.')
  const dagon = dagons.sort((a, b) => value(b, 'damage') - value(a, 'damage'))[0]
  const casts = scheduleBurstCasts([
    ...(dagon ? [{ key: dagon.key, castTime: 0, cooldown: value(dagon, 'AbilityCooldown') * (1 - best('bonus_cooldown') / 100) }] : []),
    ...combo,
  ], burst.window)
  const maxStacks = abilityValue(hero, 'lina_fiery_soul', 'fiery_soul_max_stacks')
  const startingStacks = Math.max(0, Math.min(maxStacks, settings.fieryStacks))
  let stacks = startingStacks
  let stacksUntil = 0
  let superchargeUntil = settings.linaSupercharge && settings.shard && settings.level >= 6 ? Infinity : 0
  let critUntil = 0
  let time = 0
  let serial = 0
  const queue: { time: number; id: number; run: () => void }[] = []
  const schedule = (at: number, run: () => void) => queue.push({ time: at, id: serial++, run })
  const states = new Map<string, ReturnType<typeof calculate>>()
  const state = () => {
    const supercharge = time < superchargeUntil
    const crit = settings.linaCritTalent && time < critUntil
    const key = `${stacks}:${supercharge}:${crit}`
    if (!states.has(key)) {
      const stats = calculate(hero, items, { ...settings, fieryStacks: stacks,
        linaSupercharge: supercharge, linaCritTalent: crit })
      states.set(key, stats)
      result.warnings.push(...stats.warnings, ...stats.burstWarnings)
    }
    return states.get(key)!
  }
  let busyUntil = 0
  const hydra = unique.find(item => item.key === 'hydras_breath')
  const applyMiasma = attackPoison(hydra ? value(hydra, 'poison_duration') : 0, schedule, () => {
    const stats = state()
    damage('Miasma', targetHealth(settings).maximum * (hydra ? value(hydra, 'poison_damage_per_second') : 0) / 100 * stats.spellFactor * stats.magicMitigation, 'item')
  })
  let phase: 'windup' | 'recovery' = 'windup'
  let work = hero.attackPoint ?? 0.65
  function damage(source: string, amount: number, kind: BurstEvent['kind']) {
    if (time >= burst.window - 1e-9) return
    result.events.push({ time, source, damage: amount, kind })
    result.total += amount
    if (kind === 'attack') result.attacks += amount
    else if (kind === 'item') result.items += amount
    else result.spells += amount
  }
  for (const { key: actionKey, start, release } of casts) {
    if (dagon && actionKey === dagon.key) {
      result.mana += value(dagon, 'AbilityManaCost') * (1 - best('manacost_reduction') / 100)
      schedule(release, () => damage(dagon.name, value(dagon, 'damage') * baseline.spellFactor * baseline.magicMitigation, 'item'))
      continue
    }
    const { key, ability, delay } = combo.find(action => action.key === actionKey)!
    const impact = release + delay
    schedule(start, () => {
      busyUntil = release
      // A spell interrupts an unreleased attack; recovery from a released attack can elapse.
      if (phase === 'windup') work = hero.attackPoint ?? 0.65
    })
    schedule(release, () => {})
    if (release >= burst.window - 1e-9) { result.notes.push(`${ability.name} cannot finish casting in this window.`); continue }
    result.mana += spellValue(key, 'AbilityManaCost') * (1 - best('manacost_reduction') / 100)
    if (key === 'lina_laguna_blade' && settings.shard) schedule(release, () => {
      if (superchargeUntil !== Infinity) {
        superchargeUntil = time + (ability.shardValues.supercharge_duration?.[0] ?? 0)
        schedule(superchargeUntil, () => {})
      }
    })
    if (impact >= burst.window) result.notes.push(`${ability.name} lands after the cutoff.`)
    else if (impact + burnDuration >= burst.window) result.notes.push('Slow Burn ticks after the cutoff are excluded.')
    schedule(impact, () => {
      let raw = spellValue(key, key === 'lina_dragon_slave' ? 'dragon_slave_damage' : key === 'lina_light_strike_array' ? 'light_strike_array_damage' : 'damage')
      if (key === 'lina_light_strike_array' && burst.lsaTalent && settings.level >= 15) raw += talentBonus(hero, key, 'light_strike_array_damage', 'special_bonus_unique_lina_3')
      const stats = state()
      const amount = raw * stats.spellFactor * stats.magicMitigation
      damage(ability.name, amount, 'spell')
      // Each spell owns its burn; ticks start one second after impact, without re-amplification.
      for (let tick = 1; tick <= burnDuration; tick++) schedule(time + tick, () => damage(`${ability.name} · Slow Burn`, amount * burnPct / 100 / burnDuration, 'burn'))
      stacks = Math.min(maxStacks, stacks + 1)
      stacksUntil = time + abilityValue(hero, 'lina_fiery_soul', 'fiery_soul_stack_duration')
      schedule(stacksUntil, () => { if (time >= stacksUntil - 1e-9) stacks = startingStacks })
      critUntil = time + 3
      schedule(critUntil, () => {})
    })
  }
  while (time < burst.window - 1e-9) {
    queue.sort((a, b) => a.time - b.time || a.id - b.id)
    const stats = state()
    const speed = stats.attackSpeed / 100
    const attacking = phase === 'recovery' || time >= busyUntil - 1e-9
    const completion = attacking ? time + work / speed : Infinity
    const next = Math.min(burst.window, queue[0]?.time ?? Infinity, completion)
    // Radiance preserves the existing averaged burn assumption; no cast-time loss.
    const radiance = stats.radianceBurn * (next - time)
    if (radiance > 0) damage('Radiance burn', radiance, 'item')
    if (attacking) work -= (next - time) * speed
    time = next
    if (time >= burst.window - 1e-9) break
    while (queue[0] && queue[0].time <= time + 1e-9) queue.shift()!.run()
    if (attacking && work <= 1e-9 && (phase === 'recovery' || time >= busyUntil - 1e-9)) {
      if (phase === 'windup') {
        const attack = state()
        const physical = attack.physical / attack.attacksPerSecond
        const itemDamage = procs.damagePerAttack * attack.spellFactor * attack.magicMitigation
        schedule(time + burst.distance / hero.projectileSpeed!, () => {
          if (hydra) applyMiasma(time)
          damage('Right-click', physical, 'attack')
          if (itemDamage) damage('Attack item procs (expected)', itemDamage, 'item')
          result.attackCount++
        })
        phase = 'recovery'
        work = hero.bat - (hero.attackPoint ?? 0.65)
      } else {
        phase = 'windup'
        work = hero.attackPoint ?? 0.65
      }
    }
  }
  result.events.sort((a, b) => a.time - b.time)
  result.warnings = [...new Set(result.warnings)]
  result.notes = [...new Set(result.notes)]
  return result
}

export interface BurstPurchase extends Purchase { burst: BurstResult; burstDelta: number | null; burstEfficiency: number | null }
export function compareBurstPurchases(hero: Hero, inventory: Item[], settings: Settings, burst: BurstSettings, purchases: Purchase[]): BurstPurchase[] {
  const baseline = calculateBurst(hero, inventory, settings, burst)
  return purchases.map(purchase => {
    // Freeze the baseline window: an item must not gain damage by extending its trial.
    const candidate = calculateBurst(hero, purchase.inventory, purchaseSettings(purchase, settings), { ...burst, window: baseline.window })
    const delta = baseline.warnings.length || candidate.warnings.length ? null : candidate.total - baseline.total
    return { ...purchase, burst: candidate, burstDelta: delta,
      burstEfficiency: delta === null ? null : purchase.cost > 0 ? delta * 1000 / purchase.cost : Math.abs(delta) > 1e-9 ? Math.sign(delta) * Infinity : 0 }
  })
}
