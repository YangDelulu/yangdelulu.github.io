import { abilityCoverage } from '../src/features/dota/heroEngine.ts'
import { legacySnapshot, legacyDefaults as defaults } from './dota-fixture.mjs'
import { test, expect } from '@playwright/test'
import { calculate } from '../src/features/dota/model.ts'
import { pToZ } from '../src/features/dota/heroes/p-z.ts'
import { heroModels } from '../src/features/dota/heroes/index.ts'

const data = legacySnapshot
const hero = key => data.heroes.find(h => h.key === key)
const item = key => data.items.find(i => i.key === key)
Object.assign(heroModels, pToZ)
const calc = (key, state = {}, settings = {}, items = []) => calculate(hero(key), items.map(item), { ...defaults, ...settings, heroState: state })

test('Phoenix through Zeus adapters cover all live skills and produce finite results across ranks', () => {
  expect(Object.keys(pToZ)).toHaveLength(48)
  for (const [key, model] of Object.entries(pToZ)) {
    expect(Object.keys(abilityCoverage(hero(key), model)).sort(), key).toEqual(hero(key).abilities.map(a => a.key).sort())
    for (const level of [1, 6, 12, 18, 25, 30]) {
      const result = calc(key, {}, { level })
      expect(Number.isFinite(result.dps), `${key} level ${level}`).toBe(true)
      expect(result.dps, key).toBeGreaterThan(0)
      expect(result.warnings, key).toEqual([])
    }
  }
})

test('Tiny Grow scales total attack speed while tree damage stays flat', () => {
  const plain = calc('tiny', { tiny_grow: 0 }, { level: 18 })
  const grown = calc('tiny', {}, { level: 18 })
  expect(grown.attackDamage - plain.attackDamage).toBeCloseTo(180)
  expect(grown.attackSpeed).toBeCloseTo(plain.attackSpeed * 0.65)
  expect(calc('tiny', { tiny_tree_grab_active: true }, { level: 18 }).attackDamage - grown.attackDamage).toBe(40)
})

test('Sven innate strength damage and Gods Strength scale stats rather than flat item damage', () => {
  const before = calc('sven', {}, { level: 18 }, ['demon_edge'])
  const after = calc('sven', { sven_gods_strength_active: true }, { level: 18 }, ['demon_edge'])
  const basePortion = before.attackDamage - 40
  expect(after.attackDamage).toBeCloseTo(basePortion * 2.9 + 40)
})

test('Riki Backstab remains a separately amplified non-critical physical spell', () => {
  const withCrit = calc('riki', {}, {}, ['greater_crit'])
  const frontCrit = calc('riki', { behind: false }, {}, ['greater_crit'])
  const backstabPerHit = (withCrit.physical - frontCrit.physical) / withCrit.attacksPerSecond
  expect(backstabPerHit).toBeCloseTo(withCrit.attributes[1] * 0.6)
  const kaya = calc('riki', {}, {}, ['kaya'])
  const frontKaya = calc('riki', { behind: false }, {}, ['kaya'])
  expect((kaya.physical - frontKaya.physical) / kaya.attacksPerSecond).toBeCloseTo(kaya.attributes[1] * 0.6 * 1.1)
})

test('Slardar averages one physical bash per four attacks and Haze reduces armor', () => {
  const result = calc('slardar', {}, { level: 7 })
  const noBash = calc('slardar', { slardar_bash: 0 }, { level: 7 })
  expect((result.physical - noBash.physical) / result.attacksPerSecond).toBeCloseTo(200 / 4)
  expect(calc('slardar', { slardar_amplify_damage_active: true }, { level: 18, armor: 25 }).effectiveArmor).toBe(5)
})

test('Ursa Maul makes a health-only item increase attack damage', () => {
  const plain = calc('ursa')
  const health = calc('ursa', {}, {}, ['vitality_booster'])
  expect(health.attackDamage - plain.attackDamage).toBeCloseTo(250 * 0.0175)
})

test('Void Spirit increases attribute damage and agility-derived attack speed', () => {
  const result = calc('void_spirit')
  const h = hero('void_spirit')
  expect(result.attackDamage).toBeCloseTo((h.baseDamageMin + h.baseDamageMax) / 2 + h.attributes.reduce((a, b) => a + b, 0) * 0.45 * 1.15)
  expect(result.attackSpeed).toBeCloseTo(h.baseAttackSpeed + h.attributes[1] * 1.3)
})

test('Spirit Breaker movement items improve bash damage without attack-speed effects', () => {
  const plain = calc('spirit_breaker')
  const boots = calc('spirit_breaker', {}, {}, ['boots'])
  expect(boots.attackSpeed).toBe(plain.attackSpeed)
  expect(boots.magical).toBeGreaterThan(plain.magical)
  expect(boots.magical / plain.magical).toBeCloseTo((hero('spirit_breaker').baseMovementSpeed + 45) / hero('spirit_breaker').baseMovementSpeed)
})

test('Silencer temporary and permanent Intelligence independently feed magical Glaives', () => {
  const result = calc('silencer', { stolen_int: 10, glaive_stacks: 2 })
  expect(result.attributes[2]).toBe(hero('silencer').attributes[2] + 10 + 4)
  expect(result.magical / result.attacksPerSecond).toBeCloseTo(result.attributes[2] * 0.35 * 0.75)
})

test('Zeus Shard grants passive speed when off and an additional Static Field trigger when on', () => {
  const plain = calc('zuus')
  const off = calc('zuus', { lightning_hands: false }, { shard: true })
  const on = calc('zuus', {}, { shard: true })
  expect(off.attackSpeed - plain.attackSpeed).toBe(20)
  expect(on.attackSpeed).toBe(off.attackSpeed)
  expect(off.magical / off.attacksPerSecond).toBeCloseTo(2000 * 0.035 * 0.75)
  expect(on.magical / on.attacksPerSecond).toBeCloseTo((2 * 2000 * 0.035 + 105 * 0.5) * 0.75)
})

test('Terrorblade cannot receive Demon Zeal attack speed during Metamorphosis', () => {
  const meta = calc('terrorblade', { terrorblade_metamorphosis_active: true }, { level: 18, shard: true })
  const both = calc('terrorblade', { terrorblade_metamorphosis_active: true, demon_zeal: true }, { level: 18, shard: true })
  expect(both.dps).toBe(meta.dps)
  expect(calc('terrorblade', { demon_zeal: true }, { level: 18, shard: true }).attackSpeed - calc('terrorblade', {}, { level: 18, shard: true }).attackSpeed).toBe(100)
})

test('Weaver secondary attacks apply item procs without recursive attack generation', () => {
  const result = calc('weaver', {}, { level: 7 }, ['monkey_king_bar'])
  const off = calc('weaver', { weaver_geminate_attack: 0 }, { level: 7 }, ['monkey_king_bar'])
  expect(result.attacksPerSecond).toBeGreaterThan(off.attacksPerSecond)
  expect(result.magical / result.attacksPerSecond).toBeCloseTo(0.8 * 70 * 0.75)
})


test('right-click talents require the corresponding active context', () => {
  const qop = { special_bonus_unique_queen_of_pain_1: true }
  expect(calc('queenofpain', { ...qop, queenofpain_shadow_strike_active: true }, { level: 10 }).attackSpeed - calc('queenofpain', qop, { level: 10 }).attackSpeed).toBe(35)
  const slark = { special_bonus_unique_slark_7: true }
  expect(calc('slark', { ...slark, slark_shadow_dance_active: true }, { level: 20 }).attackSpeed - calc('slark', slark, { level: 20 }).attackSpeed).toBe(100)
  const razor = { special_bonus_unique_razor_static_link_aspd: true, razor_static_link_active: true }
  expect(calc('razor', razor, { level: 25 }).attackSpeed - calc('razor', { ...razor, special_bonus_unique_razor_static_link_aspd: false }, { level: 25 }).attackSpeed).toBe(240)
})

test('Scepter Treant scales Strength by a percentage and WK Shard repeats the ensured crit as pure damage', () => {
  const treant = calc('treant', {}, { level: 18, scepterBlessing: true })
  const bloom = calc('treant', { bloom: true }, { level: 18, scepterBlessing: true })
  expect(bloom.attributes[0]).toBeCloseTo(treant.attributes[0] * 2)
  const wk = calc('skeleton_king', {}, { level: 7, shard: true, armor: 50 })
  const rate = wk.attacksPerSecond / Math.ceil(5 * wk.attacksPerSecond - 1e-9)
  expect(wk.pure).toBeCloseTo(wk.attackDamage * 2.8 * 0.75 * rate)
})

test('all selected buff, stack, upgrade, and talent combinations stay finite', () => {
  for (const [key, model] of Object.entries(pToZ)) {
    const state = Object.fromEntries(model.controls.map(c => [c.key, c.type === 'toggle' ? true : c.max ?? c.default ?? 0]))
    for (const talent of hero(key).talents) state[talent.key] = true
    const result = calc(key, state, { level: 30, shard: true, scepterBlessing: true }, ['branches'])
    expect(Number.isFinite(result.dps), key).toBe(true)
    expect(result.warnings, key).toEqual([])
  }
})
