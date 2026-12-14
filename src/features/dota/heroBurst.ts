import { armorMultiplier, calculate, itemState, value } from './model'
import type { Hero, Item, Settings } from './model'
import { createHeroContext } from './heroEngine'
import { pendingItems } from './burst'
import type { BurstResult, BurstSettings, BurstEvent } from './burst'
import { recommendedBurstWindow } from './burstWindow'
import { scheduleBurstCasts } from './burstSchedule'
import { resolveSpellBuild, spellEnabled, spellOrder, spellOwned } from './spellBuild'
import type { SpellContext, SpellPacket } from './spells/types'
import { attackPoison } from './attackPoison'

export function calculateHeroBurst(hero: Hero, items: Item[], input: Settings, burst: BurstSettings): BurstResult {
  const build = resolveSpellBuild(hero, input, burst, items)
  const settings = build.settings
  const stats = calculate(hero, items, settings)
  const distance = Math.max(0, Math.min(600, burst.distance))
  const manual = burst.window === null ? 3 : Math.max(0.1, Math.min(120, Number.isFinite(burst.window) ? burst.window : 3))
  const result: BurstResult = { window: manual, defaultWindow: 3, windowReason: '', total: 0, spells: 0, attacks: 0, items: 0, attackCount: 0, mana: 0, events: [], notes: [], warnings: [...stats.warnings, ...stats.burstWarnings] }
  if (build.overBudget) result.warnings.push('Selected ability ranks and attributes exceed available skill points. Talents use separate points.')
  const selected = spellOrder(hero, burst).filter(spec => spellEnabled(spec, burst) && spellOwned(hero, spec, settings, items) && build.ranks[spec.key] > 0)
  if (hero.key === 'invoker' && selected.length > 2) result.warnings.push('Only two spells can start invoked; Invoke slot changes are not scheduled.')
  const base = createHeroContext(hero, items, settings, [...stats.attributes])
  const ctx: SpellContext = { ...base, stats, distance, window: manual, param: (key, fallback) => burst.params?.[key] ?? fallback }
  const best = (field: string) => Math.max(0, ...items.map(i => value(i, field)))
  const cdr = Math.max(0.01, 1 - best('bonus_cooldown') / 100)
  const castFactor = Math.max(0, 1 - best('cast_speed_pct') / 100)
  let opening = 0
  const actions = selected.map(spec => {
    const ability = hero.abilities.find(a => a.key === spec.key)!
    const rank = build.ranks[spec.key]
    const get = (field: string) => base.v(spec.key, field, rank)
    const source = (field: string, fallback = 0) => field in ability.values || field in (ability.rawValues ?? {}) ? get(field) : fallback
    const point = spec.castPoint?.(ctx) ?? (ability.values.AbilityCastPoint?.length ? get('AbilityCastPoint') : /IMMEDIATE|TOGGLE/.test(ability.behavior ?? '') ? 0 : undefined)
    const channel = Math.max(0, spec.channel?.(ctx) ?? source('AbilityChannelTime'))
    const rawPackets = spec.packets?.(ctx) ?? []
    const invalid = rawPackets.some(p => !Number.isFinite(p.amount) || !Number.isFinite(p.delay ?? 0) || !Number.isFinite(p.count ?? 1) || !Number.isFinite(p.interval ?? 0))
    if (invalid) result.warnings.push(`${ability.name}: damage or timing is unresolved.`)
    const packets = invalid ? [] : rawPackets
    const unsupported = typeof spec.unsupported === 'function' ? spec.unsupported(ctx) : spec.unsupported
    if (unsupported) result.warnings.push(`${ability.name}: ${unsupported}`)
    if (point === undefined) result.notes.push(`${ability.name}: cast point unavailable; default duration is 3 seconds.`)
    result.notes.push(...(spec.notes ?? []))
    const cooldown = spec.cooldown?.(ctx) ?? source('AbilityCooldown', ability.cooldowns?.[Math.min(rank - 1, (ability.cooldowns?.length ?? 1) - 1)] ?? 0)
    const charges = (spec.charges?.(ctx) ?? source('AbilityCharges')) || undefined
    const restore = spec.chargeRestore?.(ctx) ?? source('AbilityChargeRestoreTime')
    if (charges && !restore) result.warnings.push(`${ability.name}: charge restoration timing is unavailable.`)
    const castTime = (point ?? 0) * castFactor
    opening += castTime
    const direct = packets.filter(p => (p.count ?? 1) === 1 && !p.refresh).map(p => p.delay ?? 0)
    const periodic = packets.filter(p => (p.count ?? 1) > 1 || p.refresh).map(p => p.delay ?? 0)
    if (!direct.length && periodic.length) direct.push(Math.min(...periodic))
    const impact = point === undefined ? undefined : opening + Math.max(channel, ...direct, 0)
    opening += channel
    return { key: spec.key, ability, packets, castTime, cooldown: cooldown * cdr, channel, disarm: spec.disarm?.(ctx) ?? 0,
      charges, chargeRestore: restore * cdr, impact, mana: source('AbilityManaCost') * (1 - best('manacost_reduction') / 100) }
  })
  const recommendation = recommendedBurstWindow(actions.every(a => a.castTime === 0 && a.channel === 0 && a.packets.every(p => (p.count ?? 1) > 1)) ? [] : actions)
  if (actions.length && actions.every(a => a.castTime === 0 && a.channel === 0 && a.packets.every(p => (p.count ?? 1) > 1))) recommendation.reason = 'Periodic effects · 3s default'
  result.defaultWindow = recommendation.window
  result.windowReason = recommendation.reason
  result.window = burst.window === null ? recommendation.window : manual
  ctx.window = result.window
  for (const action of actions) {
    const spec = selected.find(s => s.key === action.key)!
    const packets = spec.packets?.(ctx) ?? []
    if (packets.every(p => Number.isFinite(p.amount) && Number.isFinite(p.delay ?? 0) && Number.isFinite(p.count ?? 1) && Number.isFinite(p.interval ?? 0))) action.packets = packets
  }
  result.warnings.push(...base.warnings)
  for (const item of items) if (pendingItems[item.key]) result.warnings.push(`${item.name}: ${pendingItems[item.key]} is not modeled for burst yet.`)
  if (selected.length && items.some(i => i.key === 'mask_of_madness' && itemState(i, settings).active)) result.warnings.push('Active Mask of Madness silences spells. Turn Berserk off to compare this combo.')
  if (hero.attackPoint === undefined || (stats.ranged && !hero.projectileSpeed)) result.warnings.push('Attack animation/projectile timing is unavailable.')
  const dagons = items.filter(i => /^dagon(?:_[2-5])?$/.test(i.key) && itemState(i, settings).active)
  if (dagons.length > 1) result.warnings.push('Multiple Dagon actives need shared-cooldown validation.')
  const dagon = dagons.sort((a, b) => value(b, 'damage') - value(a, 'damage'))[0]
  const casts = scheduleBurstCasts([...(dagon ? [{ key: dagon.key, castTime: 0, cooldown: value(dagon, 'AbilityCooldown') * cdr }] : []), ...actions], result.window)
  type Event = { time: number; id: number; run: () => void }
  const queue: Event[] = []
  let id = 0, time = 0, busyUntil = 0
  const schedule = (at: number, run: () => void) => { if (at >= 0 && at < result.window - 1e-9) queue.push({ time: at, id: id++, run }) }
  const damage = (source: string, amount: number, kind: BurstEvent['kind']) => {
    result.events.push({ id: id++, time, source, damage: amount, kind }); result.total += amount
    if (kind === 'attack') result.attacks += amount
    else if (kind === 'item') result.items += amount
    else result.spells += amount
  }
  const mitigated = (packet: SpellPacket) => {
    const factor = packet.type === 'magical' ? stats.magicMitigation : packet.type === 'physical' ? armorMultiplier(stats.effectiveArmor) : 1
    const amount = packet.amount * factor * (packet.spellAmplified === false ? packet.incomingAmplified === false ? 1 : stats.incomingSpellFactor : stats.spellFactor) * stats.allDamageMultiplier
    return amount
  }
  const echo = stats.damageEcho
  const echoDelay = hero.key === 'doom_bringer' ? base.v('doom_bringer_lvl_pain', 'damage_debuff_duration', 1) : 0
  if (echo && hero.key !== 'doom_bringer') result.warnings.push('Damage echo timing needs burst validation.')
  const echoFactor = echo ? echo.pct / 100 * (echo.type === 'magical' ? stats.magicMitigation : echo.type === 'physical' ? armorMultiplier(stats.effectiveArmor) : 1) : 0
  const spellDamage = (source: string, packet: SpellPacket, kind: BurstEvent['kind']) => {
    const amount = mitigated(packet)
    damage(source, amount, kind)
    if (echoFactor) schedule(time + echoDelay, () => damage(`${source} · damage echo`, amount * echoFactor, kind))
  }
  const cycle = stats.attacksPerSecond > 0 ? 1 / stats.attacksPerSecond : Infinity
  const hydra = items.find(item => item.key === 'hydras_breath')
  const applyMiasma = attackPoison(hydra ? value(hydra, 'poison_duration') : 0, schedule, () => {
    spellDamage('Miasma', { amount: base.targetMaxHealth * (hydra ? value(hydra, 'poison_damage_per_second') : 0) / 100, type: 'magical' }, 'item')
  })
  const windup = Math.min((hero.attackPoint ?? 0.5) / Math.max(0.01, stats.attackSpeed / 100), cycle)
  let phase: 'windup' | 'recovery' = 'windup', work = windup
  const generations = new Map<string, number>()
  const tickPhases = new Map<string, { first: number; until: number }>()
  let instance = 0
  for (const cast of casts) {
    if (dagon && cast.key === dagon.key) {
      result.mana += value(dagon, 'AbilityManaCost') * (1 - best('manacost_reduction') / 100)
      schedule(cast.release, () => spellDamage(dagon.name, { amount: value(dagon, 'damage'), type: 'magical' }, 'item'))
      continue
    }
    const action = actions.find(a => a.key === cast.key)!
    const resume = Math.max(cast.end ?? cast.release, cast.release + action.disarm)
    schedule(cast.start, () => { busyUntil = Math.max(busyUntil, resume); if (phase === 'windup') work = windup })
    schedule(resume, () => {})
    if (cast.release >= result.window - 1e-9) { result.notes.push(`${action.ability.name} cannot finish casting in this window.`); continue }
    result.mana += action.mana
    const refreshTokens = new Map<string, number>()
    for (const packet of action.packets) {
      const token = packet.refresh ? refreshTokens.get(packet.refresh) ?? instance++ : instance++
      if (packet.refresh) refreshTokens.set(packet.refresh, token)
      const group = packet.refresh ? `${action.key}:${packet.refresh}` : undefined
      if (group && packet.refreshMode === 'preserve-phase' && (packet.interval ?? 0) > 0) {
        schedule(cast.release + (packet.refreshDelay ?? 0), () => {
          const interval = packet.interval!
          const initial = cast.release + (packet.delay ?? 0)
          const lastTick = initial + (Math.max(0, packet.count ?? 1) - 1) * interval
          const until = packet.refreshDuration === undefined ? lastTick + interval : time + packet.refreshDuration
          const cutoff = packet.refreshDuration === undefined ? lastTick + 1e-8 : until - 1e-9
          const previous = tickPhases.get(group)
          const first = previous && previous.until >= time - 1e-9 ? previous.first : initial
          generations.set(group, token)
          tickPhases.set(group, { first, until })
          const start = first + Math.max(0, Math.ceil((time - first - 1e-9) / interval)) * interval
          for (let at = start; at <= cutoff && at < result.window - 1e-9; at += interval) {
            schedule(at, () => { if (generations.get(group) === token) spellDamage(action.ability.name, packet, 'burn') })
          }
        })
        continue
      }
      if (group) schedule(cast.release + (packet.refreshDelay ?? 0), () => generations.set(group, token))
      for (let tick = 0; tick < Math.min(10000, Math.max(0, Math.floor(packet.count ?? 1))); tick++) {
        const at = cast.release + (packet.delay ?? 0) + tick * (packet.interval ?? 0)
        if (at >= result.window) { result.notes.push('Hits and damage-over-time ticks after the cutoff are excluded.'); break }
        schedule(at, () => { if (!group || generations.get(group) === token) spellDamage(action.ability.name, packet, (packet.count ?? 1) > 1 ? 'burn' : 'spell') })
      }
    }
  }
  // Held auras remain active through casts; attacks include expected on-hit packets only.
  const perAttack = stats.attacksPerSecond > 0 ? (stats.dps - stats.continuousDps - stats.echoDps + stats.continuousEchoDps - stats.hydraBurn) / stats.attacksPerSecond : 0
  const attackEcho = stats.attacksPerSecond > 0 ? (stats.echoDps - stats.continuousEchoDps - stats.hydraBurn * echoFactor) / stats.attacksPerSecond : 0
  if (echoDelay > 0) schedule(echoDelay, () => {})
  while (time < result.window - 1e-9) {
    queue.sort((a, b) => a.time - b.time || a.id - b.id)
    const progressing = phase === 'recovery' || time >= busyUntil - 1e-9
    const next = Math.min(result.window, queue[0]?.time ?? Infinity, progressing ? time + work : Infinity)
    const dt = next - time
    const continuous = stats.continuousDps - (time < echoDelay ? stats.continuousEchoDps : 0)
    if (continuous > 0 && dt > 0) damage('Held auras and periodic buffs', continuous * dt, 'item')
    if (progressing) work -= dt
    time = next
    if (time >= result.window - 1e-9) break
    while (queue[0]?.time <= time + 1e-9) queue.shift()!.run()
    if (progressing && work <= 1e-9 && (phase === 'recovery' || time >= busyUntil - 1e-9)) {
      if (phase === 'windup') {
        schedule(time + (stats.ranged ? distance / (hero.projectileSpeed || 1000) : 0), () => {
          if (stats.hydraBurn > 0) applyMiasma(time)
          damage('Right-click and expected on-hit effects', perAttack, 'attack'); result.attackCount++
          if (attackEcho) schedule(time + echoDelay, () => damage('Attack damage echo', attackEcho, 'attack'))
        })
        phase = 'recovery'; work = Math.max(0.001, cycle - windup)
      } else { phase = 'windup'; work = Math.max(0.001, windup) }
    }
  }
  result.events.sort((a, b) => a.time - b.time)
  result.warnings = [...new Set(result.warnings)]
  result.notes = [...new Set(result.notes)]
  return result
}
