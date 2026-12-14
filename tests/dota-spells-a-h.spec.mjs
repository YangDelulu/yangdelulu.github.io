import { legacySnapshot, legacyDefaults as defaults } from './dota-fixture.mjs'
import active from '../src/data/dota.json' with { type: 'json' }
import { resolveHeroData } from '../src/features/dota/calculationData.ts'
import { test, expect } from '@playwright/test'
import { aHSpells } from '../src/features/dota/spells/a-h.ts'
import { createHeroContext, heroControls } from '../src/features/dota/heroEngine.ts'
import { calculate } from '../src/features/dota/model.ts'

// Preserve the original numerical fixtures and check heroes added after the archive too.
const heroesByKey = new Map([...active.heroes, ...legacySnapshot.heroes].map(hero => [hero.key, hero]))
function context(key, options = {}) {
  const hero = heroesByKey.get(key)
  const data = legacySnapshot.heroes.includes(hero) ? legacySnapshot : active
  const items = (options.items ?? []).map(key => data.items.find(i => i.key === key))
  const heroState = { ...Object.fromEntries(hero.abilities.map(a => [a.key, a.maxLevel])), ...options.heroState }
  const settings = { ...defaults, calculationContext: resolveHeroData(data, key).context, level: 30, ...options.settings, heroState }
  const stats = calculate(hero, items, settings)
  return { ...createHeroContext(hero, items, settings, stats.attributes), stats, distance: options.distance ?? 300, window: 10, param: (key, fallback) => options.params?.[key] ?? fallback }
}
const spell = (hero, key) => aHSpells[hero].find(s => s.key === key)
const packets = (hero, key, options) => spell(hero, key).packets(context(hero, options))
const rawTotal = entries => entries.reduce((sum, p) => sum + p.amount * (p.count ?? 1), 0)

test('A–H roster has explicit spell coverage and snapshot-valid upgrade gates', () => {
  const heroes = [...heroesByKey.values()].filter(h => /^[A-H]/.test(h.name))
  expect(Object.keys(aHSpells).sort()).toEqual(heroes.map(h => h.key).sort())
  for (const hero of heroes) {
    expect(new Set(aHSpells[hero.key].map(s => s.key)).size).toBe(aHSpells[hero.key].length)
    for (const spec of aHSpells[hero.key]) {
      const ability = hero.abilities.find(a => a.key === spec.key)
      expect(ability, spec.key).toBeTruthy()
      if (ability.grantedByScepter) expect(spec.requires).toBe('scepter')
      if (ability.grantedByShard) expect(spec.requires).toBe('shard')
      expect(Boolean(spec.packets || spec.unsupported), spec.key).toBe(true)
    }
  }
})

test('packet adapters are finite and read only available snapshot fields, with and without upgrades', () => {
  for (const [hero, specs] of Object.entries(aHSpells)) {
    for (const upgrades of [false, true]) {
      const c = context(hero, { settings: { shard: upgrades, scepterBlessing: upgrades } })
      for (const spec of specs) {
        if (spec.requires && !upgrades) continue
        const entries = spec.packets?.(c) ?? []
        for (const p of entries) {
          expect(Number.isFinite(p.amount), `${spec.key} amount`).toBe(true)
          expect(p.amount, spec.key).toBeGreaterThanOrEqual(0)
          if (p.delay !== undefined) expect(p.delay, spec.key).toBeGreaterThanOrEqual(0)
          if (p.interval !== undefined) expect(p.interval, spec.key).toBeGreaterThan(0)
          if (p.count !== undefined) expect(Number.isInteger(p.count), `${spec.key} count`).toBe(true)
        }
        if (spec.channel) expect(spec.channel(c), spec.key).toBeGreaterThanOrEqual(0)
      }
      expect(c.warnings, hero).toEqual([])
    }
  }
})

test('Mist Coil uses snapshot damage and projectile flight, unaffected by its self damage', () => {
  expect(packets('abaddon', 'abaddon_death_coil', { distance: 650 })).toEqual([{ amount: 320, type: 'magical', delay: 0.5 }])
})

test('Acid Spray has fifteen physical ticks, not sixteen or magical damage', () => {
  const [p] = packets('alchemist', 'alchemist_acid_spray')
  expect(p).toMatchObject({ amount: 40, count: 15, interval: 1, delay: 0, type: 'physical', refresh: 'alchemist_acid_spray' })
})

test('Mana Void uses entered missing mana and does not assume an empty mana pool', () => {
  expect(rawTotal(packets('antimage', 'antimage_mana_void', { settings: { targetMana: 1000, targetManaPercent: 23.5 } }))).toBe(765)
  expect(rawTotal(packets('antimage', 'antimage_mana_void', { settings: { targetManaPercent: 100 } }))).toBe(0)
})

test('Cold Feet and Flux have per-tick damage; Scepter Flux multiplies DPS and extends duration', () => {
  expect(rawTotal(packets('ancient_apparition', 'ancient_apparition_cold_feet'))).toBe(340)
  expect(packets('ancient_apparition', 'ancient_apparition_cold_feet')[0]).toMatchObject({ delay: 0, interval: 0.5, count: 8 })
  expect(rawTotal(packets('arc_warden', 'arc_warden_flux'))).toBe(360)
  expect(rawTotal(packets('arc_warden', 'arc_warden_flux', { settings: { scepterBlessing: true } }))).toBe(720)
})

test('Bane pure damage, Brain Sap talent and Scepter channel occupancy stay distinct', () => {
  expect(rawTotal(packets('bane', 'bane_brain_sap'))).toBe(300)
  expect(packets('bane', 'bane_brain_sap')[0].type).toBe('pure')
  const grip = spell('bane', 'bane_fiends_grip')
  expect(grip.channel(context('bane'))).toBe(5.75)
  expect(grip.channel(context('bane', { settings: { scepterBlessing: true } }))).toBe(0)
  expect(rawTotal(grip.packets(context('bane')))).toBe(900)
  expect(rawTotal(grip.packets(context('bane', { settings: { scepterBlessing: true } })))).toBe(900)
})

test('Scepter Shuriken adds independent physical Jinada without a second normal attack', () => {
  expect(packets('bounty_hunter', 'bounty_hunter_shuriken_toss')).toEqual([{ amount: 310, type: 'magical', delay: 0.3 }])
  expect(packets('bounty_hunter', 'bounty_hunter_shuriken_toss', { settings: { scepterBlessing: true } })).toEqual([{ amount: 310, type: 'magical', delay: 0.3 }, { amount: 175, type: 'physical', delay: 0.3 }])
})

test('Double Edge scales with item Strength and Quill Spray caps damage', () => {
  const before = packets('centaur', 'centaur_double_edge')[0].amount
  const after = packets('centaur', 'centaur_double_edge', { items: ['reaver'] })[0].amount
  expect(after - before).toBeCloseTo(25 * 1.5)
  expect(packets('bristleback', 'bristleback_quill_spray', { params: { quillStacks: 30 } })[0].amount).toBe(500)
})

test('Chaos Bolt averages its random damage range and keeps travel separate', () => {
  expect(packets('chaos_knight', 'chaos_knight_chaos_bolt', { distance: 450 })[0]).toEqual({ amount: 295, type: 'magical', delay: 0.5 })
})

test('Frostbite, Battery Assault and Rocket Barrage convert rates without double counting', () => {
  expect(rawTotal(packets('crystal_maiden', 'crystal_maiden_frostbite'))).toBe(300)
  expect(rawTotal(packets('rattletrap', 'rattletrap_battery_assault'))).toBe(1425)
  expect(rawTotal(packets('gyrocopter', 'gyrocopter_rocket_barrage'))).toBe(780)
})

test('Multishot fires one projectile per wave at source-defined wave spacing', () => {
  const c = context('drow_ranger', { distance: 0 })
  const [p] = spell('drow_ranger', 'drow_ranger_multishot').packets(c)
  expect(p.count).toBe(3)
  expect(p.interval).toBeCloseTo(0.55)
  expect(p.delay).toBe(0.1)
  expect(p.amount).toBeCloseTo(c.stats.attackDamage * 1.4)
})

test('Earth Splitter splits max-health damage between armor and magic resistance', () => {
  expect(packets('elder_titan', 'elder_titan_earth_splitter', { settings: { targetHealth: 4000 } })).toEqual([{ amount: 1000, type: 'physical', delay: 2.7182 }, { amount: 1000, type: 'magical', delay: 2.7182 }])
})

test('Black Hole occupies its channel and adds Scepter max-health damage once', () => {
  const spec = spell('enigma', 'enigma_black_hole')
  expect(spec.channel(context('enigma'))).toBe(4)
  expect(rawTotal(packets('enigma', 'enigma_black_hole'))).toBeCloseTo(800)
  expect(packets('enigma', 'enigma_black_hole')[0]).toMatchObject({ interval: 1, delay: 1, count: 4 })
  expect(rawTotal(packets('enigma', 'enigma_black_hole', { settings: { scepterBlessing: true, targetHealth: 2500 } }))).toBeCloseTo(1200)
})

test('Sharpshooter full charge and Life Break travel delay are not instant damage', () => {
  const sharp = spell('hoodwink', 'hoodwink_sharpshooter')
  expect(sharp.channel(context('hoodwink'))).toBe(3)
  expect(sharp.packets(context('hoodwink', { distance: 1100 }))[0]).toMatchObject({ amount: 1350, delay: 3.5, type: 'magical' })
  expect(packets('huskar', 'huskar_life_break', { distance: 600, settings: { targetHealth: 4000, targetHealthPercent: 75 } })[0]).toEqual({ amount: 1320, delay: 0.5, type: 'magical' })
})

test('unresolved geometry, summons and instant-attack skills expose explicit reasons', () => {
  for (const [hero, key] of [['clinkz', 'clinkz_burning_barrage'], ['crystal_maiden', 'crystal_maiden_freezing_field'], ['earthshaker', 'earthshaker_echo_slam'], ['gyrocopter', 'gyrocopter_homing_missile']]) {
    expect(spell(hero, key).unsupported).toBeTruthy()
  }
})


test('local skill control upgrade metadata matches granted abilities across the roster', () => {
  const missing = []
  for (const hero of heroesByKey.values()) for (const control of heroControls(hero)) {
    const ability = hero.abilities.find(a => a.key === (control.ability ?? control.key))
    const requires = ability?.grantedByScepter ? 'scepter' : ability?.grantedByShard ? 'shard' : undefined
    if (requires && requires !== control.requires) missing.push({ hero: hero.key, control: control.key, requires })
  }
  expect(missing).toEqual([])
})
