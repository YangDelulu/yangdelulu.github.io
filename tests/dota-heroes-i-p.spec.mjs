import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { calculate, defaults } from '../src/features/dota/model.ts'
import { createHeroContext, rankLimit } from '../src/features/dota/heroEngine.ts'
import { iToP } from '../src/features/dota/heroes/i-p.ts'
import { heroModels } from '../src/features/dota/heroes/index.ts'

Object.assign(heroModels, iToP)
const snapshot = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url)))
const hero = key => snapshot.heroes.find(h => h.key === key)
const item = key => snapshot.items.find(i => i.key === key)
const calc = (key, state = {}, items = [], overrides = {}) => calculate(hero(key), items.map(item), { ...defaults, level: 18, armor: 0, resistance: 0, heroState: state, ...overrides })

test('I–P adapters cover every live skill and yield finite item comparisons', () => {
  const expected = snapshot.heroes.slice(40, 78).filter(h => h.key !== 'lina')
  expect(Object.keys(iToP).sort()).toEqual(expected.map(h => h.key).sort())
  for (const h of expected) {
    expect(Object.keys(iToP[h.key].coverage).sort()).toEqual(h.abilities.map(a => a.key).sort())
    for (const setting of [{ level: 1 }, { level: 30 }]) {
      const result = calc(h.key, {}, ['power_treads', 'lesser_crit'], setting)
      expect(Number.isFinite(result.dps), h.key).toBe(true)
      expect(result.dps, h.key).toBeGreaterThan(0)
      expect(result.warnings, h.key).toEqual([])
    }
  }
})

test('Invoker uses chosen orb ranks and one Scepter choice for attributes and Alacrity', () => {
  const state = { invoker_quas: 4, invoker_wex: 4, invoker_exort: 4, invoker_alacrity_on: true, invoker_scepter_orb: 2 }
  const plain = calc('invoker', state)
  const scepter = calc('invoker', state, [], { scepterBlessing: true })
  expect(scepter.attributes[0]).toBe(plain.attributes[0])
  expect(scepter.attributes[1]).toBe(plain.attributes[1])
  expect(scepter.attributes[2] - plain.attributes[2]).toBe(1)
  expect(scepter.attackDamage - plain.attackDamage).toBe(13)
  expect(scepter.attackSpeed).toBe(plain.attackSpeed)
  const wex = calc('invoker', { ...state, invoker_scepter_orb: 1 }, [], { scepterBlessing: true })
  expect(wex.attackSpeed - plain.attackSpeed).toBe(13)
  expect(wex.attackDamage).toBe(plain.attackDamage)
})

test('Muerta Gunslinger hits a lone target and carries independent item procs', () => {
  const state = { muerta_gunslinger: 4 }
  const off = calc('muerta', { ...state, muerta_gunslinger_on: false }, ['monkey_king_bar'])
  const on = calc('muerta', { ...state, muerta_gunslinger_on: true }, ['monkey_king_bar'])
  expect(on.physical / off.physical).toBeCloseTo(1.45)
  expect(on.magical / off.magical).toBeCloseTo(1.45)
  const veil = calc('muerta', { ...state, muerta_pierce_the_veil: 3, muerta_veil_on: true })
  expect(veil.physical).toBe(0)
  expect(veil.magical).toBeGreaterThan(on.physical)
  expect(calc('muerta', { ...state, muerta_pierce_the_veil: 0, muerta_target_ethereal: true }).dps).toBe(0)
})

test('Morphling only shifts natural stats and Ogre cannot gain item Intelligence', () => {
  const base = calc('morphling', { morphling_morph_agi: 4 }, ['ogre_axe', 'blade_of_alacrity'])
  const shifted = calc('morphling', { morphling_morph_agi: 4, morphling_shift: 300 }, ['ogre_axe', 'blade_of_alacrity'])
  expect(shifted.attributes[0]).toBeGreaterThanOrEqual(11)
  expect(shifted.attributes[0] + shifted.attributes[1]).toBeCloseTo(base.attributes[0] + base.attributes[1])
  expect(shifted.dps).toBeGreaterThan(base.dps)
  const ogre = calc('ogre_magi', {}, ['mystic_staff'])
  expect(ogre.attributes[2]).toBe(0)
  expect(ogre.attackDamage).toBe(calc('ogre_magi').attackDamage)
  const late = calc('morphling', { morphling_morph_agi: 4, morphling_shift: 300, special_bonus_strength_35: true }, ['ogre_axe'], { level: 30, attributePoints: 7 })
  expect(late.attributes[0]).toBe(1 + 10 + 14 + 35)
})

test('Meepo item bonuses divide among clones and MegaMeepo adds fused attributes', () => {
  const one = { meepo_divided_we_stand: 0 }, four = { meepo_divided_we_stand: 3 }
  const oneItem = calc('meepo', one, ['claymore', 'gloves'])
  const fourItem = calc('meepo', four, ['claymore', 'gloves'])
  expect(oneItem.attackDamage - calc('meepo', one).attackDamage).toBe(20)
  expect(fourItem.attackDamage - calc('meepo', four).attackDamage).toBe(5)
  expect(fourItem.attackSpeed - calc('meepo', four).attackSpeed).toBe(5)
  expect(calc('meepo', four, ['greater_crit']).critMultiplier).toBeCloseTo(1 + .3 / 4 * 1.25)
  const plain = calc('meepo', four, ['blade_of_alacrity'], { scepterBlessing: true })
  const mega = calc('meepo', { ...four, meepo_fused: 3 }, ['blade_of_alacrity'], { scepterBlessing: true })
  expect(mega.attributes[1] / plain.attributes[1]).toBeCloseTo(2.2)
  expect(rankLimit(hero('meepo'), 'meepo_divided_we_stand', 2)).toBe(0)
  expect(rankLimit(hero('meepo'), 'meepo_divided_we_stand', 3)).toBe(1)
})

test('Lifestealer Feast scales with target maximum health and Infest fixes attack cadence', () => {
  const small = calc('life_stealer', { life_stealer_feast: 4 }, [], { targetHealth: 2000 })
  const large = calc('life_stealer', { life_stealer_feast: 4 }, [], { targetHealth: 4000 })
  expect((large.physical - small.physical) / small.attacksPerSecond).toBeCloseTo(65)
  const state = { life_stealer_feast: 4, life_stealer_infest: 3, lifestealer_infest_on: true }
  const fast = calc('life_stealer', state, ['moon_shard'], { scepterBlessing: true })
  const slow = calc('life_stealer', state, [], { scepterBlessing: true })
  expect(fast.attacksPerSecond).toBe(1)
  expect(slow.attacksPerSecond).toBe(1)
  expect(calc('life_stealer', state, ['moon_shard']).attacksPerSecond).toBeGreaterThan(1)
})

test('Marci Unleash accounts for the gap between five-hit combos', () => {
  const state = { marci_bodyguard: 4, marci_unleash: 3, marci_unleash_on: true }
  const result = calc('marci', state)
  const uninterrupted = result.attackSpeed / (hero('marci').bat * 100)
  expect(result.attacksPerSecond).toBeCloseTo(5 / (4 / uninterrupted + 1.5))
  expect(result.attacksPerSecond).toBeLessThan(uninterrupted)
  expect(result.magical / result.attacksPerSecond).toBeCloseTo(150 / 5)
  expect(calc('marci', state, ['moon_shard']).dps).toBeGreaterThan(result.dps)
})

test('Kez stances select BAT and seven seconds of bleed uses percentage points', () => {
  const state = { kez_kazurai_katana: 4, kez_falcon_rush_on: false }
  const katana = calc('kez', state)
  const sai = calc('kez', { ...state, kez_sai: true })
  expect(katana.effectiveBat).toBe(1.9)
  expect(sai.effectiveBat).toBe(1.5)
  expect(katana.physical / (katana.attackDamage * katana.attacksPerSecond)).toBeCloseTo(1 + .12 * 7)
  expect(sai.critMultiplier).toBeCloseTo(1.2)
  const swap = calc('kez', { ...state, kez_katana_swap_hit: true })
  expect(swap.physical / katana.physical).toBeCloseTo(1.12)
})

test('Omniknight Hammer includes base damage scaling without multiplying flat item damage', () => {
  const state = { omniknight_hammer_of_purity: 4, omniknight_hammer_on: true }
  const base = calc('omniknight', state)
  const claymore = calc('omniknight', state, ['claymore'])
  const strength = calc('omniknight', state, ['ogre_axe'])
  expect(claymore.pure).toBeCloseTo(base.pure)
  expect(strength.pure).toBeGreaterThan(base.pure)
  expect(base.pure).toBeGreaterThan(90 / 5)
})

test('night and self-buff scaling use live innate level metadata', () => {
  const day = calc('night_stalker', { night_stalker_night: false })
  const night = calc('night_stalker', { night_stalker_night: true })
  expect(night.attackSpeed - day.attackSpeed).toBe(38 + 2 * 18)
  const scepter = calc('night_stalker', { night_stalker_night: true }, [], { scepterBlessing: true })
  expect(scepter.attackSpeed - night.attackSpeed).toBeCloseTo(50)
  const h = hero('luna'), settings = { ...defaults, level: 18, heroState: {} }
  const ctx = createHeroContext(h, [], settings, h.attributes, iToP.luna)
  expect(iToP.luna.resolve(ctx).flatDamage).toBe(36)
})

test('Outworld Destroyer mana items and Intelligence increase Arcane Orb separately', () => {
  const state = { obsidian_destroyer_arcane_orb: 4, obsidian_destroyer_objurgation: 4, od_orb_on: true, od_mana_pct: 80 }
  const base = calc('obsidian_destroyer', state)
  const mana = calc('obsidian_destroyer', state, ['energy_booster'])
  const intelligence = calc('obsidian_destroyer', state, ['mystic_staff'])
  expect((mana.pure - base.pure) / base.attacksPerSecond).toBeCloseTo(250 * .8 * .13)
  expect((intelligence.pure - base.pure) / base.attacksPerSecond).toBeCloseTo(25 * 12 * .8 * .13)
  expect(mana.attackDamage).toBe(base.attackDamage)
})

test('Medusa attacks and magic item procs respond independently to petrification', () => {
  const state = { medusa_stone_gaze: 3 }
  const base = calc('medusa', state, ['monkey_king_bar'])
  const stone = calc('medusa', { ...state, medusa_petrified: true }, ['monkey_king_bar'])
  expect(stone.physical / base.physical).toBeCloseTo(1.55)
  expect(stone.magical).toBe(base.magical)
})

test('Largo Croak echoes item magic damage but not ordinary attacks', () => {
  const on = { largo_croak_of_genius: 4, largo_croak_on: true }
  const off = { ...on, largo_croak_on: false }
  expect(calc('largo', on).dps).toBe(calc('largo', off).dps)
  const before = calc('largo', off, ['monkey_king_bar'])
  const after = calc('largo', on, ['monkey_king_bar'])
  expect(after.physical).toBe(before.physical)
  expect(after.magical / before.magical).toBeCloseTo(1.45)
})

test('Kez echoes halve random item procs but apply full guaranteed mana burn', () => {
  const state = { kez_falcon_rush: 4, kez_falcon_rush_on: true, kez_sai: true, kez_kazurai_katana: 0 }
  const offState = { ...state, kez_falcon_rush_on: false }
  const off = calc('kez', offState, ['monkey_king_bar'])
  const on = calc('kez', state, ['monkey_king_bar'])
  expect(on.magical / off.magical).toBeCloseTo(1.5)
  expect(on.physical / off.physical).toBeCloseTo(1.45)
  const burnOn = calc('kez', state, ['diffusal_blade'])
  const dryOn = calc('kez', state, ['diffusal_blade'], { replenishingMana: false })
  const burnOff = calc('kez', offState, ['diffusal_blade'])
  const dryOff = calc('kez', offState, ['diffusal_blade'], { replenishingMana: false })
  expect((burnOn.physical - dryOn.physical) / (burnOff.physical - dryOff.physical)).toBeCloseTo(2)
})

test('Entangle lockout is unaffected by Octarine and Scepter removes it', () => {
  const state = { lone_druid_entangle: 4, lone_druid_entangle_on: true }
  const base = calc('lone_druid', state)
  expect(calc('lone_druid', state, ['octarine_core']).magical).toBeCloseTo(base.magical)
  const upgraded = calc('lone_druid', state, [], { scepterBlessing: true })
  expect(upgraded.magical).toBeGreaterThan(base.magical)
  expect(upgraded.magical).toBeLessThanOrEqual(90)
})

test('Jakiro Fire includes max-health talent and Frost declares unverified bonus instances', () => {
  const state = { jakiro_liquid_fire: 4, jakiro_fire_on: true }
  const fire = calc('jakiro', state, [], { level: 25 })
  const talent = calc('jakiro', { ...state, special_bonus_unique_jakiro_3: true }, [], { level: 25 })
  expect(talent.magical - fire.magical).toBeCloseTo(70)
  const frost = calc('jakiro', { jakiro_liquid_fire: 4, jakiro_ice_on: true })
  expect(frost.magical).toBeGreaterThan(0)
  expect(frost.warnings.some(w => w.includes('Liquid Frost'))).toBe(true)
})
