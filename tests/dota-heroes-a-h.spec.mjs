import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { calculate, defaults, armorMultiplier } from '../src/features/dota/model.ts'
import { createHeroContext } from '../src/features/dota/heroEngine.ts'
import { heroModelsA } from '../src/features/dota/heroes/a-h.ts'

const snapshot = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const hero = key => snapshot.heroes.find(h => h.key === key)
const item = key => snapshot.items.find(i => i.key === key)
const calc = (key, state = {}, items = [], settings = {}) => calculate(hero(key), items.map(item), { ...defaults, level: 30, ...settings, heroState: state })
const context = (key, state = {}, settings = {}, attrs = [100, 100, 100]) => createHeroContext(hero(key), [], { ...defaults, level: 30, ...settings, heroState: state }, [...attrs], heroModelsA[key])

test('every A–H hero and ability has an explicit reviewed classification', () => {
  const group = snapshot.heroes.filter(h => h.name <= 'Huskar')
  expect(group).toHaveLength(40)
  for (const h of group) {
    const model = heroModelsA[h.key]
    expect(model, h.name).toBeTruthy()
    expect(Object.keys(model.coverage).sort(), h.name).toEqual(h.abilities.map(a => a.key).sort())
    const state = Object.fromEntries(model.controls.map(c => [c.key, c.type === 'toggle' ? true : c.type === 'rank' ? 4 : c.default ?? 0]))
    const result = calc(h.key, state, [], { shard: true, scepterBlessing: true })
    expect(Number.isFinite(result.dps), h.name).toBe(true)
    expect(result.dps, h.name).toBeGreaterThan(0)
    expect(result.warnings.filter(w => w.includes('missing from the snapshot')), h.name).toEqual([])
  }
})

test('Drow scales item agility with level-dependent Precision Aura', () => {
  const state = { drow_ranger_marksmanship: 0 }
  const before = calc('drow_ranger', state)
  const after = calc('drow_ranger', state, ['blade_of_alacrity'])
  // 10 + 1 per hero level = 40% at level 30.
  expect(after.attributes[1] - before.attributes[1]).toBeCloseTo(14)
  expect(after.attackDamage - before.attackDamage).toBeCloseTo(14)
  expect(after.attackSpeed - before.attackSpeed).toBeCloseTo(14)
})

test('Drow Marksmanship ignores only the specified base armor and does not crit its bonus', () => {
  const result = calc('drow_ranger', { drow_ranger_marksmanship: 3, targetBaseArmor: 10 }, [], { armor: 20 })
  const attack = result.attackDamage * (0.6 * armorMultiplier(20) + 0.4 * armorMultiplier(10))
  const proc = 0.4 * 90 * armorMultiplier(10)
  expect(result.physical).toBeCloseTo((attack + proc) * result.attacksPerSecond)
  const disabled = calc('drow_ranger', { drow_ranger_marksmanship: 3, marksmanship: false }, [], { armor: 20 })
  expect(disabled.physical).toBeCloseTo(disabled.attackDamage * disabled.attacksPerSecond * armorMultiplier(20))
})

test('Scepter adds Hypothermia damage but Blessing grants no item attributes', () => {
  const state = { drow_ranger_frost_arrows: 4, drow_ranger_marksmanship: 0, hypothermia: 9 }
  const base = calc('drow_ranger', state)
  const blessed = calc('drow_ranger', state, [], { scepterBlessing: true })
  expect(blessed.attributes).toEqual(base.attributes)
  expect(blessed.attackDamage - base.attackDamage).toBeCloseTo(9 * 18)
})

test('Drow Glacier multiplies total attack damage including item flat damage', () => {
  const state = { drow_ranger_marksmanship: 0 }
  const before = calc('drow_ranger', state, ['demon_edge'], { shard: true })
  const after = calc('drow_ranger', { ...state, glacier: true }, ['demon_edge'], { shard: true })
  expect(after.physical).toBeCloseTo(before.physical * 1.25)
})

test('Axe gains strength from armor items, agility armor, and active armor buffs', () => {
  const before = calc('axe')
  expect(calc('axe', {}, ['chainmail']).attributes[0] - before.attributes[0]).toBeCloseTo(2)
  expect(calc('axe', {}, ['blade_of_alacrity']).attributes[0] - before.attributes[0]).toBeCloseTo(10 / 6 * 0.5)
  expect(calc('axe', { extraArmor: 20 }).attributes[0] - before.attributes[0]).toBeCloseTo(10)
  expect(calc('axe', { alone: false }, ['chainmail']).attributes[0]).toBe(calc('axe', { alone: false }).attributes[0])
})

test('Clockwerk armor item gold efficiency includes Armor Power', () => {
  const before = calc('rattletrap')
  const armored = calc('rattletrap', {}, ['chainmail'])
  expect(armored.attackDamage).toBe(before.attackDamage)
  const baseAttacks = before.attackDamage * before.attacksPerSecond
  expect(armored.dps - before.dps).toBeCloseTo(baseAttacks * 4 * 0.0025)
  expect(calc('rattletrap', { chainmails: 1 }).dps).toBeCloseTo(armored.dps)
})

test('Brewed Up multiplies attack speed and critical chance, not critical damage', () => {
  const c = context('brewmaster', { brewmaster_drunken_brawler: 4, brewed: true })
  const effect = heroModelsA.brewmaster.resolve(c)
  expect(effect.bonusAttackSpeed).toBe(100)
  expect(effect.crits).toEqual([{ chance: 0.5, multiplier: 1.8 }])
})

test('Huskar health curve is linear, capped at 10%, and stacked spears include spell amplification', () => {
  const full = calc('huskar', { huskar_berserkers_blood: 4, healthPercent: 100 })
  const half = calc('huskar', { huskar_berserkers_blood: 4, healthPercent: 55 })
  const low = calc('huskar', { huskar_berserkers_blood: 4, healthPercent: 1 })
  expect(half.attackSpeed - full.attackSpeed).toBeCloseTo(160)
  expect(low.attackSpeed - full.attackSpeed).toBeCloseTo(320)
  const spears = calc('huskar', { huskar_burning_spear: 4, healthPercent: 100 }, ['kaya'], { resistance: 25 })
  expect(spears.magical).toBeCloseTo(16 * 9 * spears.attacksPerSecond * 1.1 * 0.75)
})

test('Bloodrage shard scales with dummy health and Bloodrage spell amplification', () => {
  const state = { bloodseeker_bloodrage: 4 }
  const without = calc('bloodseeker', state)
  const withShard = calc('bloodseeker', state, [], { shard: true })
  expect(withShard.dps - without.dps).toBeCloseTo(withShard.attacksPerSecond * 2000 * 0.015 * 1.3)
})

test('Ancient Apparition Scepter removes Chilling Touch cooldown and resistance debuff composes', () => {
  const c = context('ancient_apparition', { ancient_apparition_ice_vortex: 4 }, { resistance: 40 })
  expect(heroModelsA.ancient_apparition.resolve(c).resistanceDelta).toBe(-15)
  const result = calc('ancient_apparition', { ancient_apparition_chilling_touch: 4 }, [], { scepterBlessing: true })
  expect(result.magical).toBeCloseTo(125 * result.attacksPerSecond * 0.75)
})

test('Mana Break respects replenishing mana and the Scepter percent addition', () => {
  const state = { antimage_mana_break: 4 }
  const c = context('antimage', state, { scepterBlessing: true })
  expect(heroModelsA.antimage.resolve(c).packets[0].amount).toBeCloseTo((40 + 1000 * 0.06) * 0.65)
  const empty = context('antimage', state, { replenishingMana: false })
  expect(heroModelsA.antimage.resolve(empty).packets[0].amount).toBe(0)
})

test('Arc permanent attributes and Dark Seer intelligence correctly value stat items', () => {
  const arc = calc('arc_warden', { runes: 10 })
  const plain = calc('arc_warden')
  arc.attributes.forEach((v, i) => expect(v - plain.attributes[i]).toBe(15))
  const dark = calc('dark_seer', {}, ['mystic_staff'])
  expect(dark.attackSpeed - calc('dark_seer').attackSpeed).toBe(25)
})

test('Brood Hunger reduces BAT with talent and excludes flat item damage from its base bonus', () => {
  const state = { broodmother_insatiable_hunger: 4, special_bonus_unique_broodmother_1: true }
  const c = context('broodmother', state)
  expect(heroModelsA.broodmother.resolve(c).bat).toBeCloseTo(hero('broodmother').bat - 0.15)
  const before = calc('broodmother', state)
  const after = calc('broodmother', state, ['demon_edge'])
  expect(after.attackDamage - before.attackDamage).toBe(40)
})

test('Dragon Knight black dragon upgrades burn but does not double primary-target splash', () => {
  const state = { dragon_knight_wyrms_wrath: 0, dragon_knight_elder_dragon_form: 3 }
  const before = calc('dragon_knight', state)
  const after = calc('dragon_knight', state, [], { scepterBlessing: true })
  expect(before.magical).toBeCloseTo(25 * 0.75)
  expect(after.magical).toBeCloseTo(35 * 0.75)
  expect(after.physical).toBe(before.physical)
})

test('Faceless Void recursive Time Lock adds attacks and on-hit damage', () => {
  const base = calc('faceless_void', { faceless_void_time_lock: 0 })
  const result = calc('faceless_void', { faceless_void_time_lock: 4 })
  expect(result.attacksPerSecond).toBeCloseTo(base.attacksPerSecond / 0.76)
  expect(result.magical).toBeCloseTo(result.attacksPerSecond * 0.24 * 30 * 0.75)
})

test('Gyrocopter Side Gunner is independent of normal attack speed', () => {
  const without = calc('gyrocopter', { sideGunner: false }, [], { scepterBlessing: true })
  const withGunner = calc('gyrocopter', { sideGunner: true }, [], { scepterBlessing: true })
  expect(withGunner.attacksPerSecond - without.attacksPerSecond).toBeCloseTo(1 / 1.3)
  expect(withGunner.dps - without.dps).toBeCloseTo(without.attackDamage / 1.3)
})

test('Chaos Strike retains its distribution when it competes with Daedalus', () => {
  const result = calc('chaos_knight', { chaos_knight_chaos_strike: 4 }, ['greater_crit'])
  let expected = 0
  for (let crit = 120; crit <= 270; crit++) expected += 0.3333 / 151 * (0.3 * Math.max(2.25, crit / 100) + 0.7 * crit / 100)
  expected += (1 - 0.3333) * (0.3 * 2.25 + 0.7)
  expect(result.critMultiplier).toBeCloseTo(expected)
})

test('Luminosity averages four-attack cycles and does not enable a stale Scepter upgrade', () => {
  const state = { dawnbreaker_luminosity: 4 }
  const basic = calc('dawnbreaker', state)
  const scepter = calc('dawnbreaker', state, [], { scepterBlessing: true })
  expect(basic.critMultiplier).toBeCloseTo(1.25)
  expect(scepter.critMultiplier).toBe(basic.critMultiplier)
  const talented = calc('dawnbreaker', { ...state, special_bonus_unique_dawnbreaker_luminosity_attack_count: true })
  expect(talented.critMultiplier).toBeCloseTo(1 + 1 / 3)
})

test('Elder Titan Momentum talent makes boots contribute to attack speed', () => {
  const state = { special_bonus_unique_elder_titan_momentum_attack_speed: true }
  const before = calc('elder_titan', state)
  const after = calc('elder_titan', state, ['boots'])
  expect(after.attackSpeed - before.attackSpeed).toBeCloseTo(45 * 0.20)
})

test('Doom Lvl ? Pain boosts the delayed echo at matching target levels', () => {
  const normal = calc('doom_bringer', { targetLevel: 17 }, [], { level: 20, resistance: 25 })
  const boosted = calc('doom_bringer', { targetLevel: 18 }, [], { level: 20, resistance: 25 })
  expect(normal.magical).toBeCloseTo(normal.physical * 0.10 * 0.75)
  expect(boosted.magical).toBeCloseTo(boosted.physical * 0.166 * 0.75)
})

test('Alchemist Greed talent damage is based on explicit stacks and talent unlock', () => {
  const state = { greedStacks: 8, special_bonus_unique_alchemist_7: true }
  const baseline = calc('alchemist', { greedStacks: 8 })
  expect(calc('alchemist', state).attackDamage - baseline.attackDamage).toBeCloseTo(8 * 3)
  expect(calc('alchemist', state, [], { level: 14 }).attackDamage).toBe(calc('alchemist', {}, [], { level: 14 }).attackDamage)
})

test('Hoodwink Boomerang amplifies spell procs multiplicatively with Kaya', () => {
  const items = ['javelin', 'kaya']
  const before = calc('hoodwink', {}, items, { shard: true })
  const after = calc('hoodwink', { boomerang: true }, items, { shard: true })
  expect(after.magical).toBeCloseTo(before.magical * 1.2)
  expect(after.physical).toBe(before.physical)
})
