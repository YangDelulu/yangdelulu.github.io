import { test, expect } from '@playwright/test'
import { calculate, defaults, expectedCrit } from '../src/features/dota/model.ts'
import { createHeroContext, rankLimit } from '../src/features/dota/heroEngine.ts'
import { heroModels } from '../src/features/dota/heroes/index.ts'

const hero = {
  id: -1, key: 'engine_fixture', name: 'Engine fixture', primary: 0, ranged: false,
  attributes: [20, 0, 10], gains: [0, 0, 0], damageMin: 100, damageMax: 100,
  baseDamageMin: 80, baseDamageMax: 80, bat: 2, baseAttackSpeed: 100,
  abilities: [], talents: [],
}
const ability = (key, values, extra = {}) => ({ key, name: key, description: '', values, shardValues: {}, bonuses: {}, ...extra })
const run = (effects, settings = {}, extra = {}) => {
  heroModels.engine_fixture = { controls: [], resolve: () => effects, ...extra }
  try { return calculate(hero, [], { ...defaults, ...settings }) }
  finally { delete heroModels.engine_fixture }
}

test('hero pipeline separates typed packets, crit eligibility, and spell amplification', () => {
  const result = run({
    crits: [{ chance: 1, multiplier: 2 }], spellAmp: 100,
    packets: [
      { source: 'attack bonus', type: 'physical', rate: 'attack', amount: 20 },
      { source: 'spell', type: 'magical', rate: 'second', amount: 10, spellAmplified: true },
      { source: 'unamplified', type: 'magical', rate: 'second', amount: 10 },
      { source: 'pure hit', type: 'pure', rate: 'attack', amount: 12 },
    ],
  }, { armor: 10, resistance: 50 })
  expect(result.physical).toBeCloseTo((100 * 2 + 20) * 0.5 * 0.625)
  expect(result.magical).toBe(15)
  expect(result.pure).toBe(6)
  expect(result.dps).toBeCloseTo(89.75)
})

test('hero BAT, cap, and fixed attack sequences resolve independently', () => {
  expect(run({ bat: 1, bonusAttackSpeed: 1000, attackSpeedCap: 900 }).attacksPerSecond).toBe(9)
  expect(run({ fixedAttacksPerSecond: 4, attackDamageFactor: 0.5 }).physical).toBe(200)
  expect(run({ fixedAttacksPerSecond: 4, attackCycle: { attacks: 5, pause: 1.5 } }).attacksPerSecond).toBe(2)
  expect(run({ bat: 1.2 }).effectiveBat).toBe(1.2)
})

test('cooldown packets, refreshed damage-over-time, and attack conversion remain separate', () => {
  const result = run({ attackDamageType: 'magical', packets: [
    { source: 'cooldown', type: 'pure', rate: 'attack', amount: 40, cooldown: 3 },
    { source: 'refresh', type: 'pure', rate: 'second', amount: 10, duration: 1 },
  ] }, { spellAmp: 0, resistance: 25 })
  expect(result.physical).toBe(0)
  expect(result.magical).toBe(37.5)
  expect(result.pure).toBe(15) // First attack after a 3s cooldown arrives at 4s; DOT uptime 50%.
})

test('base armor piercing applies independently to attacks and typed packets', () => {
  const result = run({ armorIgnoreChance: 0.5, armorIgnored: 10, packets: [
    { source: 'pierce', type: 'physical', rate: 'attack', amount: 20, armorIgnored: 10 },
  ] }, { armor: 10 })
  expect(result.physical).toBeCloseTo(100 * 0.5 * (0.5 * 0.625 + 0.5) + 20 * 0.5)
})

test('source values apply signed upgrades, percent changes, hero scaling, and selected talent operations', () => {
  const fixture = { ...hero, abilities: [ability('test', { cooldown: [8], speed: [38], damage: [100] }, {
    innate: true, maxLevel: 1, rawValues: {
      cooldown: { value: '8', special_bonus_scepter: '-1', special_bonus_shard: '-100%' },
      speed: { value: '38', hero_levelup: '+2' },
    }, bonuses: { damage: [{ name: 'talent', value: 25, operation: 0 }] },
  })], talents: [ability('talent', { value: [25] })] }
  const ctx = createHeroContext(fixture, [], { ...defaults, level: 10, scepterBlessing: true, heroState: { talent: true } }, [20, 0, 10])
  expect(ctx.v('test', 'cooldown')).toBe(7)
  expect(ctx.v('test', 'speed')).toBe(58)
  expect(ctx.v('test', 'damage')).toBe(125)
  expect(createHeroContext(fixture, [], { ...defaults, shard: true }, [20, 0, 10]).v('test', 'cooldown')).toBe(0)
})

test('rank controls clamp to exceptional unlock schedules and upgrade gates', () => {
  const fixture = { ...hero, abilities: [ability('ult', {}, { type: 1, maxLevel: 3, requiredLevel: 6, levelsBetweenUpgrades: 6 })] }
  expect(rankLimit(fixture, 'ult', 5)).toBe(0)
  expect(rankLimit(fixture, 'ult', 12)).toBe(2)
  const model = { controls: [{ key: 'ult', label: 'Ultimate', type: 'rank', default: 3, requires: 'scepter' }], resolve: () => ({}) }
  expect(createHeroContext(fixture, [], { ...defaults, level: 18 }, [], model).rank('ult')).toBe(0)
  expect(createHeroContext(fixture, [], { ...defaults, level: 12, scepterBlessing: true }, [], model).rank('ult')).toBe(2)
})


test('uniform hero crit rolls compete with item crits instead of averaging first', () => {
  expect(expectedCrit([{ chance: 1, minMultiplier: 1.2, multiplier: 2.7 }])).toBeCloseTo(1.95)
  const handComputed = Array.from({ length: 151 }, (_, index) => Math.max(2, (120 + index) / 100)).reduce((sum, value) => sum + value, 0) / 151
  expect(expectedCrit([{ chance: 1, minMultiplier: 1.2, multiplier: 2.7 }, { chance: 1, multiplier: 2 }])).toBeCloseTo(handComputed)
})

test('damage echo uses post-mitigation outgoing damage once without recursion', () => {
  const result = run({ damageEcho: { type: 'magical', pct: 20 } }, { armor: 10, resistance: 25 })
  expect(result.physical).toBe(31.25)
  expect(result.magical).toBe(31.25 * 0.2 * 0.75)
})


test('extra attacks do not recurse and cooldown crits respect their event rate', () => {
  const extra = run({ extraAttacks: { interval: 3, count: 1 } })
  expect(extra.attacksPerSecond).toBe(0.75) // One extra at every second ordinary attack.
  expect(extra.dps).toBe(75)
  expect(run({ crits: [{ chance: 1, multiplier: 3, cooldown: 3 }] }).critMultiplier).toBe(2)
  expect(run({ packets: [{ source: 'bash', type: 'pure', rate: 'attack', amount: 100, chance: 0.25, cooldown: 3 }] }).pure).toBe(10)
})

test('negative resistance amplifies magic and fixed attack damage keeps separate procs', () => {
  expect(run({ attackDamageType: 'magical' }, { resistance: -25 }).magical).toBe(62.5)
  const result = run({ fixedAttackDamage: 60, attackDamageScale: 0.5, packets: [{ source: 'proc', type: 'pure', rate: 'attack', amount: 30 }] })
  expect(result.attackDamage).toBe(110)
  expect(result.physical).toBe(55)
  expect(result.pure).toBe(15)
})


test('spell-only echoes include eligible attack procs but exclude attack damage', () => {
  const result = run({ damageEcho: { type: 'magical', pct: 50, spellOnly: true }, packets: [
    { source: 'spell proc', type: 'pure', rate: 'attack', amount: 20, spellAmplified: true },
    { source: 'attack proc', type: 'pure', rate: 'attack', amount: 40 },
  ] })
  expect(result.physical).toBe(50)
  expect(result.pure).toBe(30)
  expect(result.magical).toBe(3.75)
})


test('resource talents add maximum resources without counting regeneration as capacity', () => {
  const fixture = { ...hero, talents: [
    ability('special_bonus_hp_200', { value: [200] }), ability('special_bonus_hp_regen_3', { value: [3] }),
    ability('special_bonus_mp_200', { value: [200] }), ability('special_bonus_mp_regen_150', { value: [1.5] }),
  ] }
  const heroState = Object.fromEntries(fixture.talents.map(talent => [talent.key, true]))
  const ctx = createHeroContext(fixture, [], { ...defaults, level: 30, heroState }, [20, 0, 10])
  expect(ctx.maxHealth).toBe(760)
  expect(ctx.maxMana).toBe(395)
})
