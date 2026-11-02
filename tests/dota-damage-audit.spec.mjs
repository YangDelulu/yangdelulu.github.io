import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { calculate, defaults, expectedCrit, rankPurchases } from '../src/features/dota/model.ts'
import { burstDefaults, calculateBurst, compareBurstPurchases } from '../src/features/dota/burst.ts'
import { recommendedTarget } from '../src/features/dota/target.ts'

const data = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const hero = key => data.heroes.find(h => h.key === key)
const item = key => data.items.find(i => i.key === key)
const calc = (key, keys = [], options = {}) => calculate(hero(key), keys.map(item), { ...defaults, ...options })

// Enumerate joint outcomes rather than using the engine's sorted-roll/CDF formula.
function enumerateCrits(crits, index = 0, highest = 1) {
  if (index === crits.length) return highest
  const { chance, multiplier, minMultiplier = multiplier } = crits[index]
  const low = Math.round(minMultiplier * 100), high = Math.round(multiplier * 100)
  let expected = (1 - chance) * enumerateCrits(crits, index + 1, highest)
  for (let roll = low; roll <= high; roll++) expected += chance / (high - low + 1) * enumerateCrits(crits, index + 1, Math.max(highest, roll / 100))
  return expected
}

test('overlapping crit rolls match exhaustive joint outcomes, including ranges and guaranteed hits', () => {
  for (const crits of [
    [], [{ chance: 0, multiplier: 4.5 }], [{ chance: 1, multiplier: 1.5 }],
    Array(6).fill({ chance: 0.3, multiplier: 2.25 }),
    [{ chance: 0.17, multiplier: 4.5 }, { chance: 0.3, multiplier: 2.25 }, { chance: 0.3, multiplier: 1.6 }],
    [{ chance: 1, multiplier: 1.5 }, { chance: 0.3, multiplier: 2.25 }],
    [{ chance: 0.3333, minMultiplier: 1.2, multiplier: 2.7 }, { chance: 0.3, multiplier: 2.25 }, { chance: 0.3, multiplier: 1.6 }],
  ]) {
    const expected = enumerateCrits(crits)
    expect(expectedCrit(crits)).toBeCloseTo(expected, 10)
    expect(expectedCrit([...crits].reverse())).toBeCloseTo(expected, 10)
  }
  expect(expectedCrit(Array(6).fill({ chance: 0.3, multiplier: 2.25 }))).toBeCloseTo(1 + (1 - 0.7 ** 6) * 1.25, 12)
})

test('nonstandard base attack speed and BAT both affect attack rate', () => {
  const lina = calc('lina'), windrunner = calc('windrunner')
  expect(lina.attackSpeed).toBe(121)
  expect(lina.attacksPerSecond).toBeCloseTo(121 / 160, 12)
  expect(windrunner.attackSpeed).toBe(110)
  expect(windrunner.attacksPerSecond).toBeCloseTo(110 / 150, 12)
})

test('Butterfly multiplies base plus agility speed, leaving flat item and Fiery Soul speed outside', () => {
  const result = calc('lina', ['power_treads', 'butterfly', 'moon_shard'], { level: 18, fierySoul: 4 })
  const agility = 21 + 17 * 2.4 + 6 + 10 + 30
  const speed = (100 + agility) * 1.2 + 25 + 140 + 7 * 28
  expect(result.uncappedAttackSpeed).toBeCloseTo(speed, 10)
  expect(result.attackSpeed).toBeCloseTo(speed, 10)
  expect(result.attacksPerSecond).toBeCloseTo(speed / 160, 10)
})

test('speed stops adding damage at cap while a crit purchase still uses the capped rate', () => {
  const options = { level: 18, fierySoul: 4, armor: 16 }
  const keys = ['moon_shard', 'moon_shard', 'moon_shard', 'moon_shard']
  const base = calc('lina', keys, options), extraSpeed = calc('lina', [...keys, 'moon_shard'], options)
  expect(base.attackSpeed).toBe(700)
  expect(base.attacksPerSecond).toBeCloseTo(700 / 160, 12)
  expect(extraSpeed.uncappedAttackSpeed).toBeGreaterThan(base.uncappedAttackSpeed)
  expect(extraSpeed.dps).toBeCloseTo(base.dps, 12)
  const crit = calc('lina', [...keys, 'greater_crit'], options)
  expect(crit.physical).toBeCloseTo((127 + 88) * 1.375 * (700 / 160) / 1.96, 10)
})

test('Lina burst attack count uses windup and capped cycle, rather than DPS times duration', () => {
  const h = hero('lina'), options = { ...defaults, level: 18, fierySoul: 4 }
  const keys = ['moon_shard', 'moon_shard', 'moon_shard', 'moon_shard']
  const burst = { ...burstDefaults, distance: 0, window: 1, disabled: Object.fromEntries(h.abilities.map(a => [a.key, true])) }
  const result = calculateBurst(h, keys.map(item), options, burst)
  expect(result.events.filter(e => e.kind === 'attack').map(e => e.time)).toEqual([
    expect.closeTo(0.65 / 7, 10), expect.closeTo(0.65 / 7 + 1.6 / 7, 10),
    expect.closeTo(0.65 / 7 + 2 * 1.6 / 7, 10), expect.closeTo(0.65 / 7 + 3 * 1.6 / 7, 10),
  ])
})

test('weighted extra attacks withhold cooldown-sensitive lightning and burst rankings', () => {
  for (const [key, heroState] of [
    ['jakiro', { jakiro_fire_on: false, jakiro_ice_on: false }],
    ['faceless_void', { faceless_void_time_lock: 4 }],
    ['muerta', { muerta_gunslinger: 4, muerta_gunslinger_on: true }],
    ['troll_warlord', { troll_warlord_fervor: 4, fervor_stacks: 10 }],
    ['puck', { puck_dream_coil: 3, puck_dream_coil_active: true }],
  ]) {
    const h = hero(key), options = { ...defaults, level: 18, heroState, shard: true, scepterBlessing: true }
    const result = calculate(h, [], options)
    expect(result.burstWarnings, key).toContain('Extra-attack timing needs discrete burst validation.')
    const lightning = calculate(h, [item('mjollnir')], options)
    expect(lightning.warnings.join(' '), key).toContain('clustered or modified attack procs')
    expect(rankPurchases(h, [], options, [item('mjollnir')]), key).toEqual([])
    const purchases = rankPurchases(h, [], options, [item('greater_crit')])
    expect(purchases, key).toHaveLength(1)
    const burst = { ...burstDefaults, window: 3, disabled: Object.fromEntries(h.abilities.map(a => [a.key, true])) }
    expect(compareBurstPurchases(h, [], options, burst, purchases)[0].burstDelta, key).toBeNull()
  }
})

test('disabling extra attacks restores comparisons and uniform Omnislash stays eligible', () => {
  for (const [key, heroState] of [
    ['faceless_void', { faceless_void_time_lock: 0 }],
    ['muerta', { muerta_gunslinger_on: false }],
    ['juggernaut', { juggernaut_omni_slash: 3, juggernaut_omnislash_on: true }],
  ]) {
    const options = { ...defaults, level: 18, heroState }
    const result = calculate(hero(key), [item('mjollnir')], options)
    expect(result.warnings, key).toEqual([])
    expect(result.burstWarnings, key).not.toContain('Extra-attack timing needs discrete burst validation.')
    expect(rankPurchases(hero(key), [], options, [item('mjollnir')]), key).toHaveLength(1)
  }
})

test('dummy gold advances assumed stage, even at low level, without modeling actual defensive items', () => {
  expect(recommendedTarget(1, 10000)).toEqual(recommendedTarget(18, 0))
  expect(recommendedTarget(18, 0)).toMatchObject({ armor: 16, resistance: 33, health: 2300, mana: 1000 })
  expect(recommendedTarget(18, 30000)).toEqual(recommendedTarget(30, 0))
})
