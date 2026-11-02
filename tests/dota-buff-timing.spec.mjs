import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { calculate, defaults } from '../src/features/dota/model.ts'
import { computeRightClickWindow, heroBuffTiming, heroBuffSources, itemBuffTiming, timingLabel } from '../src/features/dota/buffTiming.ts'
import { heroControls } from '../src/features/dota/heroEngine.ts'

const data = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const hero = key => data.heroes.find(h => h.key === key)
const item = key => data.items.find(i => i.key === key)
const settings = extra => ({ ...defaults, level: 30, ...extra })

test('timing registry binds existing controls to explicit snapshot fields', () => {
  for (const [key, sources] of Object.entries(heroBuffSources)) {
    const h = hero(key)
    const controls = heroControls(h)
    for (const source of sources) {
      const a = h.abilities.find(a => a.key === source.ability)
      expect(a, `${key}/${source.ability}`).toBeTruthy()
      if (!['lina', 'windrunner'].includes(key)) expect(controls.some(c => c.key === source.control), `${key}/${source.control}`).toBe(true)
      for (const field of [source.duration, source.attacks, source.cooldown].filter(Boolean)) {
        expect(field in a.values || field in (a.rawValues ?? {}), `${source.ability}.${field}`).toBe(true)
      }
    }
  }
})

test('item duration and cooldown uptime follow snapshot values and current cooldown reduction', () => {
  const h = hero('lina'), mask = item('mask_of_madness'), octarine = item('octarine_core')
  const base = itemBuffTiming(mask)
  expect(base.duration).toBe(mask.values.berserk_duration[0])
  expect(base.uptime).toBeCloseTo(base.duration / mask.values.AbilityCooldown[0] * 100)
  const reduced = itemBuffTiming(mask, { hero: h, items: [mask, octarine], settings: settings() })
  expect(reduced.cooldown).toBeCloseTo(base.cooldown * (1 - octarine.values.bonus_cooldown[0] / 100))
  expect(reduced.uptime).toBeGreaterThan(base.uptime)
  expect(timingLabel(reduced)).toMatch(/6s \| 50% uptime/)
  expect(itemBuffTiming(item('ancient_janggo')).note).toContain('charges remain')
})

test('item cooldown reduction includes Tinker intelligence and remains independent of DPS', () => {
  const h = hero('tinker'), mask = item('mask_of_madness'), s = settings()
  const input = { hero: h, items: [mask], settings: s }
  const result = calculate(h, [mask], s)
  const a = h.abilities.find(a => a.key === 'tinker_eureka')
  const reduction = Math.min(a.values.max_cdr[0], result.attributes[2] / a.values.int_per_one_cdr[0]) / 100
  expect(itemBuffTiming(mask, input).cooldown).toBeCloseTo(mask.values.AbilityCooldown[0] * (1 - reduction))
  expect(calculate(h, [mask], s).dps).toBe(result.dps)
})

test('Tinker uses the same cooldown-reduction fraction for Witch Blade poison procs', () => {
  const h = hero('tinker'), blade = item('witch_blade'), s = settings({ resistance: 0 })
  const result = calculate(h, [blade], s)
  const a = h.abilities.find(a => a.key === 'tinker_eureka')
  const reduction = Math.min(a.values.max_cdr[0], result.attributes[2] / a.values.int_per_one_cdr[0]) / 100
  const cooldown = (blade.values.passive_cooldown?.[0] ?? blade.values.AbilityCooldown[0]) * (1 - reduction)
  const interval = Math.ceil(cooldown * result.attacksPerSecond - 1e-9) / result.attacksPerSecond
  expect(result.magical).toBeCloseTo(result.attributes[2] * blade.values.int_damage_multiplier[0] * Math.min(1, blade.values.slow_duration[0] / interval))
})

test('shortest enabled finite effect gates the attack window and instant items do not', () => {
  const h = hero('windrunner'), mask = item('mask_of_madness'), s = settings({ focusFire: 3 })
  const together = computeRightClickWindow(h, [mask, item('dagon_5')], s)
  expect(together.duration).toBe(mask.values.berserk_duration[0])
  expect(together.limiting.map(b => b.name)).toEqual(['Berserk'])
  const off = computeRightClickWindow(h, [{ ...mask, state: { active: false } }, item('dagon_5')], s)
  expect(off.duration).toBe(h.abilities.find(a => a.key === 'windrunner_focusfire').values.AbilityDuration[0])
  expect(off.limiting.map(b => b.name)).toEqual(['Focus Fire'])
  expect(itemBuffTiming(item('dagon_5')).kind).toBe('instant')
  expect(timingLabel(itemBuffTiming(item('dagon_5')))).toContain('Instant | 15s CD')
})

test('permanent toggles and permanent self Empower have no artificial expiry', () => {
  expect(computeRightClickWindow(hero('axe'), [item('armlet'), item('radiance')], settings()).duration).toBeUndefined()
  const h = hero('magnataur'), s = settings({ heroState: { magnataur_empower: 4 } })
  expect(computeRightClickWindow(h, [], s).duration).toBeUndefined()
  expect(computeRightClickWindow(h, [], s).active[0].kind).toBe('toggle')
})

test('Lina upgrade windows require actual ownership but shop previews can expose timing', () => {
  const h = hero('lina'), s = settings({ fierySoul: 4, linaFlameCloak: true, linaSupercharge: true })
  const noUpgrade = computeRightClickWindow(h, [], s)
  expect(noUpgrade.active.map(b => b.key)).not.toContain('linaFlameCloak')
  expect(noUpgrade.active.map(b => b.key)).not.toContain('linaSupercharge')
  const cloak = computeRightClickWindow(h, [item('ultimate_scepter')], s)
  expect(cloak.limiting.map(b => b.key)).toEqual(['linaFlameCloak'])
  expect(cloak.duration).toBe(h.abilities.find(a => a.key === 'lina_flame_cloak').values.flame_cloak_duration[0])
  expect(computeRightClickWindow(h, [], { ...s, shard: true }).duration).toBe(5)
  expect(computeRightClickWindow(h, [], { ...s, shard: true, level: 5 }).active.map(b => b.key)).not.toContain('linaSupercharge')
  expect(heroBuffTiming(h, 'linaFlameCloak', [], s)).toBeUndefined()
  expect(heroBuffTiming(h, 'linaFlameCloak', [], s, undefined, 'scepter').duration).toBe(7)
  const laguna = h.abilities.find(a => a.key === 'lina_laguna_blade')
  expect(heroBuffTiming(h, 'linaSupercharge', [], { ...s, shard: true, heroState: { lina_laguna_blade: 2 } }).cooldown).toBe(laguna.values.AbilityCooldown[1])
})

test('hero duration resolves selected talents without embedding their numeric balance values', () => {
  const h = hero('sven'), s = settings({ heroState: { sven_gods_strength: 3, sven_gods_strength_active: true } })
  const ability = h.abilities.find(a => a.key === 'sven_gods_strength')
  const baseline = computeRightClickWindow(h, [], s)
  expect(baseline.duration).toBe(ability.values.AbilityDuration[0])
  const synthetic = structuredClone(h)
  const a = synthetic.abilities.find(a => a.key === ability.key)
  const talent = synthetic.talents[0]
  a.rawValues.AbilityDuration = { value: String(a.values.AbilityDuration[0]), [talent.key]: '+9' }
  a.bonuses.AbilityDuration = [{ name: talent.key, value: 9, operation: 0 }]
  expect(computeRightClickWindow(synthetic, [], { ...s, heroState: { ...s.heroState, [talent.key]: true } }).duration).toBe(baseline.duration + 9)
})

test('finite attack charges shorten the window at the calculated attack speed', () => {
  const h = hero('ursa'), s = settings({ heroState: { ursa_overpower: 4, ursa_overpower_active: true } })
  const stats = calculate(h, [], s)
  const result = computeRightClickWindow(h, [], s, stats)
  const a = h.abilities.find(a => a.key === 'ursa_overpower')
  expect(result.duration).toBeCloseTo(a.values.max_attacks[3] / stats.attacksPerSecond)
  expect(result.limiting[0].note).toContain('attacks')
})

test('removed duration data stays visibly unknown instead of turning into a permanent buff', () => {
  const h = structuredClone(hero('sven'))
  const a = h.abilities.find(a => a.key === 'sven_gods_strength')
  delete a.values.AbilityDuration
  delete a.rawValues.AbilityDuration
  const result = computeRightClickWindow(h, [], settings({ heroState: { sven_gods_strength: 3, sven_gods_strength_active: true } }))
  expect(result.duration).toBeUndefined()
  expect(result.unknown.map(b => b.key)).toEqual(['sven_gods_strength_active'])
  expect(timingLabel(result.unknown[0])).toBe('Duration unknown')
})

test('unclassified temporary effects are visibly unverified while ordinary stances remain continuous', () => {
  const h = hero('kez'), s = settings({ heroState: { kez_sai: true, kez_parry_mark: true } })
  const result = computeRightClickWindow(h, [], s)
  expect(result.unknown.map(b => b.key)).toEqual(['kez_parry_mark'])
  expect(result.active.map(b => b.key)).not.toContain('kez_sai')
})

test('missing attack-charge metadata does not silently promise the full duration', () => {
  const h = structuredClone(hero('ursa'))
  const a = h.abilities.find(a => a.key === 'ursa_overpower')
  delete a.values.max_attacks
  delete a.rawValues.max_attacks
  const result = computeRightClickWindow(h, [], settings({ heroState: { ursa_overpower: 4, ursa_overpower_active: true } }))
  expect(result.duration).toBeUndefined()
  expect(result.unknown.map(b => b.key)).toEqual(['ursa_overpower_active'])
})
