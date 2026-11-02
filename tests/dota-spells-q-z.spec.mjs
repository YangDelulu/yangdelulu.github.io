import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { qZSpells } from '../src/features/dota/spells/q-z.ts'
import { createHeroContext } from '../src/features/dota/heroEngine.ts'
import { calculate, defaults } from '../src/features/dota/model.ts'

const snapshot = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
function context(key, options = {}) {
  const hero = snapshot.heroes.find(h => h.key === key)
  const settings = { ...defaults, level: 30, ...options.settings, heroState: {
    ...Object.fromEntries(hero.abilities.map(a => [a.key, a.innate || a.grantedByScepter || a.grantedByShard ? 1 : a.maxLevel])),
    ...options.state,
  } }
  const items = (options.items ?? []).map(k => snapshot.items.find(i => i.key === k))
  const stats = calculate(hero, items, settings)
  const ctx = createHeroContext(hero, items, settings, stats.attributes)
  return { ...ctx, stats, distance: options.distance ?? 300, window: options.window ?? 3,
    param: (key, fallback) => options.params?.[key] ?? fallback }
}
const spell = (hero, key) => qZSpells[hero].find(s => s.key === key)
const total = packets => packets.reduce((n, p) => n + p.amount * (p.count ?? 1), 0)

test('Q–Z catalog covers all 44 heroes and references real snapshot abilities', () => {
  expect(Object.keys(qZSpells).sort()).toEqual(snapshot.heroes.filter(h => h.name[0] >= 'Q').map(h => h.key).sort())
  for (const [key, spells] of Object.entries(qZSpells)) {
    const hero = snapshot.heroes.find(h => h.key === key)
    expect(new Set(spells.map(s => s.key)).size, key).toBe(spells.length)
    for (const spec of spells) {
      const ability = hero.abilities.find(a => a.key === spec.key)
      expect(ability, spec.key).toBeTruthy()
      if (ability.grantedByScepter) expect(spec.requires, spec.key).toBe('scepter')
      if (ability.grantedByShard) expect(spec.requires, spec.key).toBe('shard')
      if (typeof spec.unsupported === 'string') expect(spec.unsupported.length).toBeGreaterThan(30)
    }
  }
})

test('every Q–Z packet is finite, nonnegative, and uses present snapshot values with upgrades', () => {
  for (const [hero, spells] of Object.entries(qZSpells)) {
    for (const upgrades of [false, true]) {
      const ctx = context(hero, { settings: { shard: upgrades, scepterBlessing: upgrades } })
      for (const spec of spells) {
        if (spec.requires && !upgrades) continue
        for (const p of spec.packets?.(ctx) ?? []) {
          expect(Number.isFinite(p.amount), `${spec.key} amount`).toBeTruthy()
          expect(p.amount, spec.key).toBeGreaterThanOrEqual(0)
          expect(p.delay ?? 0, spec.key).toBeGreaterThanOrEqual(0)
          if (p.count !== undefined) {
            expect(Number.isInteger(p.count), spec.key).toBeTruthy()
            expect(p.count, spec.key).toBeGreaterThanOrEqual(0)
            expect(p.interval, spec.key).toBeGreaterThan(0)
          }
        }
        const reason = typeof spec.unsupported === 'function' ? spec.unsupported(ctx) : spec.unsupported
        if (reason) expect(reason.length).toBeGreaterThan(20)
      }
      expect(ctx.warnings, `${hero} upgrades=${upgrades}`).toEqual([])
    }
  }
})

test('Queen of Pain Sonic Wave distributes pure damage across fourteen ticks after projectile travel', () => {
  const ctx = context('queenofpain', { distance: 450 })
  const packets = spell('queenofpain', 'queenofpain_sonic_wave').packets(ctx)
  expect(packets).toHaveLength(1)
  expect(packets[0].type).toBe('pure')
  expect(packets[0].count).toBe(14)
  expect(packets[0].interval).toBe(0.1)
  expect(packets[0].delay).toBe(0.5)
  expect(total(packets)).toBeCloseTo(625)
  const talent = context('queenofpain', { state: { special_bonus_unique_queen_of_pain_7: true } })
  expect(total(spell('queenofpain', 'queenofpain_sonic_wave').packets(talent))).toBeCloseTo(875)
})

test('Slark Dark Pact waits before ten separate pulses and does not count self damage', () => {
  const [p] = spell('slark', 'slark_dark_pact').packets(context('slark'))
  expect(p.delay).toBe(1.5)
  expect(p.interval).toBe(0.1)
  expect(p.count).toBe(10)
  expect(p.amount).toBe(30)
})

test('Skywrath Bolt scales with Intelligence while Flare deals its total to one hero', () => {
  const ctx = context('skywrath_mage')
  const bolt = spell('skywrath_mage', 'skywrath_mage_arcane_bolt')
  expect(total(bolt.packets(ctx))).toBeCloseTo(150 + ctx.attributes[2] * 1.5)
  const stronger = context('skywrath_mage', { items: ['mystic_staff'] })
  expect(total(bolt.packets(stronger)) - total(bolt.packets(ctx))).toBeCloseTo(25 * 1.5)
  const [flare] = spell('skywrath_mage', 'skywrath_mage_mystic_flare').packets(ctx)
  expect(flare.count).toBe(20)
  expect(flare.amount).toBe(80)
  expect(flare.interval).toBe(0.1)
})

test('health-based poison packets use maximum health and refreshing debuff groups', () => {
  const ctx = context('venomancer', { distance: 600, settings: { targetHealth: 3000 } })
  const [impact, plague] = spell('venomancer', 'venomancer_noxious_plague').packets(ctx)
  expect(impact.amount).toBe(250)
  expect(impact.delay).toBe(0.5)
  expect(plague.amount).toBe(30)
  expect(plague.count).toBe(16)
  expect(plague.delay).toBe(0.75)
  expect(plague.refresh).toBe('venomancer_noxious_plague')
  const snake = spell('venomancer', 'venomancer_snakebite').packets(ctx)
  expect(total(snake)).toBe(370)
})

test('channel spells occupy their actual channel time and keep delayed impacts separate', () => {
  const wind = context('windrunner', { distance: 600 })
  const shot = spell('windrunner', 'windrunner_powershot')
  expect(shot.channel(wind)).toBe(1)
  expect(shot.packets(wind)[0].delay).toBe(1.2)
  expect(total(shot.packets(wind))).toBe(470)
  const shaman = context('shadow_shaman')
  const shackles = spell('shadow_shaman', 'shadow_shaman_shackles')
  expect(shackles.channel(shaman)).toBe(4.2)
  expect(total(shackles.packets(shaman))).toBeCloseTo(280)
  const voidCtx = context('void_spirit')
  const dissimilate = spell('void_spirit', 'void_spirit_dissimilate')
  expect(dissimilate.channel(voidCtx)).toBe(1.1)
  expect(dissimilate.packets(voidCtx)[0].delay).toBe(1.1)
})

test('Viper Nethertoxin ramps per tick and Viper Strike remains separate', () => {
  const ctx = context('viper', { distance: 0 })
  const packets = spell('viper', 'viper_nethertoxin').packets(ctx)
  expect(packets).toHaveLength(16)
  expect(packets[0].amount).toBe(22.5)
  expect(packets[0].delay).toBe(0.5)
  expect(packets[8].amount).toBe(62.5)
  expect(packets[15].amount).toBe(62.5)
  expect(total(spell('viper', 'viper_viper_strike').packets(ctx))).toBe(900)
})

test('Zeus spell hits each add one Static Field at held current health, with gated Nimbus', () => {
  const ctx = context('zuus', { settings: { targetHealth: 2500 } })
  const arc = spell('zuus', 'zuus_arc_lightning').packets(ctx)
  expect(arc[1].amount).toBe(180)
  expect(arc[0].amount).toBeCloseTo(2500 * ctx.v('zuus_static_field', 'damage_health_pct') / 100)
  expect(spell('zuus', 'zuus_cloud').requires).toBe('scepter')
  const upgraded = context('zuus', { settings: { scepterBlessing: true, targetHealth: 2500 } })
  const [cloud] = spell('zuus', 'zuus_cloud').packets(upgraded)
  expect(cloud.count).toBe(12)
  expect(cloud.interval).toBe(2.5)
  expect(cloud.delay).toBe(0)
})

test('held on-hit buffs are not added again as burst spells', () => {
  for (const [hero, key] of [['treant', 'treant_leech_seed'], ['zuus', 'zuus_lightning_hands'], ['tusk', 'tusk_walrus_punch'], ['windrunner', 'windrunner_focusfire'], ['weaver', 'weaver_geminate_attack']]) {
    expect(spell(hero, key)).toBeUndefined()
  }
})

test('Sven Scepter travel adds flat spell damage and can be disabled per scenario', () => {
  const spec = spell('sven', 'sven_storm_bolt')
  expect(total(spec.packets(context('sven')))).toBe(320)
  expect(total(spec.packets(context('sven', { settings: { scepterBlessing: true } })))).toBe(500)
  expect(total(spec.packets(context('sven', { settings: { scepterBlessing: true }, params: { storm_hammer_travel: 0 } })))).toBe(320)
})

test('Death Ward and Switcheroo use unamplified pure unit attacks and the correct attack speed', () => {
  const ward = spell('witch_doctor', 'witch_doctor_death_ward')
  const ctx = context('witch_doctor', { items: ['kaya'], settings: { shard: true }, distance: 300 })
  expect(ward.channel(ctx)).toBe(8)
  const [p] = ward.packets(ctx)
  expect(p.type).toBe('pure')
  expect(p.spellAmplified).toBe(false)
  expect(p.incomingAmplified).toBe(false)
  expect(p.amount).toBe(120)
  expect(p.interval).toBe(0.22)
  expect(p.count).toBe(37)
  expect(p.delay).toBe(0)
  const switcheroo = spell('witch_doctor', 'witch_doctor_voodoo_switcheroo')
  const [s] = switcheroo.packets(ctx)
  expect(switcheroo.requires).toBe('shard')
  expect(switcheroo.channel(ctx)).toBe(2.5)
  expect(s.interval).toBeCloseTo(0.4)
  expect(s.delay).toBe(0.3)
  expect(s.count).toBe(7)
})

test('Shrapnel ticks eleven times and Shackles duration talent adds ticks without diluting damage', () => {
  const [p] = spell('sniper', 'sniper_shrapnel').packets(context('sniper'))
  expect(p.count).toBe(11)
  expect(p.delay).toBe(1.2)
  expect(total([p])).toBe(825)
  const shackles = spell('shadow_shaman', 'shadow_shaman_shackles')
  const ctx = context('shadow_shaman', { settings: { scepterBlessing: true }, state: { special_bonus_unique_shadow_shaman_2: true } })
  expect(shackles.channel(ctx)).toBe(5.7)
  expect(total(shackles.packets(ctx))).toBeCloseTo(280 / 4.2 * 5.7)
  expect(shackles.packets(ctx)).toHaveLength(1)
})

test('Scepter changes Resonant Pulse into two charges while base casts keep their normal cooldown', () => {
  const spec = spell('void_spirit', 'void_spirit_resonant_pulse')
  const base = context('void_spirit')
  const upgraded = context('void_spirit', { settings: { scepterBlessing: true } })
  expect(spec.charges(base)).toBe(0)
  expect(spec.cooldown(base)).toBe(18)
  expect(spec.charges(upgraded)).toBe(2)
  expect(spec.chargeRestore(upgraded)).toBe(18)
  expect(spec.cooldown(upgraded)).toBe(0.25)
})

test('Soul Rip excludes Undying and the target while supplied nearby units are capped', () => {
  const spec = spell('undying', 'undying_soul_rip')
  expect(total(spec.packets(context('undying')))).toBe(0)
  expect(total(spec.packets(context('undying', { params: { soul_rip_units: 6 } })))).toBe(300)
  expect(total(spec.packets(context('undying', { params: { soul_rip_units: 30 } })))).toBe(500)
})
