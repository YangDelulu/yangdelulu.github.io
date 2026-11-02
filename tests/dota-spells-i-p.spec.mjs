import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { iPSpells } from '../src/features/dota/spells/i-p.ts'
import { calculate, defaults } from '../src/features/dota/model.ts'
import { createHeroContext } from '../src/features/dota/heroEngine.ts'

const data = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
function fixture(heroKey, overrides = {}, params = {}, itemKeys = []) {
  const hero = data.heroes.find(h => h.key === heroKey)
  const heroState = Object.fromEntries(hero.abilities.map(a => [a.key, a.maxLevel]))
  const settings = { ...defaults, level: 30, ...overrides, heroState: { ...heroState, ...overrides.heroState } }
  const items = itemKeys.map(key => data.items.find(i => i.key === key))
  const stats = calculate(hero, items, settings)
  const base = createHeroContext(hero, items, settings, stats.attributes)
  return { ...base, stats, window: 10, distance: 300, param: (key, fallback) => params[key] ?? fallback }
}
const spec = (hero, ability) => iPSpells[hero].find(s => s.key === ability)
const packets = (hero, ability, overrides, params, items) => spec(hero, ability).packets(fixture(hero, overrides, params, items))
const sum = ps => ps.reduce((n, p) => n + p.amount * (p.count ?? 1), 0)

test('I–P roster has explicit adapters and owned upgrade gates match the snapshot', () => {
  const roster = data.heroes.filter(h => /^[I-P]/i.test(h.name) && h.key !== 'lina')
  expect(Object.keys(iPSpells).sort()).toEqual(roster.map(h => h.key).sort())
  for (const hero of roster) for (const s of iPSpells[hero.key]) {
    const ability = hero.abilities.find(a => a.key === s.key)
    expect(ability, `${hero.key}/${s.key}`).toBeTruthy()
    if (ability.grantedByScepter) expect(s.requires).toBe('scepter')
    if (ability.grantedByShard) expect(s.requires).toBe('shard')
    if (typeof s.unsupported === 'string') expect(s.defaultEnabled).toBe(false)
  }
})

test('modeled packets stay finite across base and owned upgrades without missing fields', () => {
  for (const hero of Object.keys(iPSpells)) for (const upgraded of [false, true]) {
    const c = fixture(hero, { scepterBlessing: upgraded, shard: upgraded })
    for (const s of iPSpells[hero]) {
      if (!s.packets || (s.requires && !upgraded)) continue
      c.warnings.length = 0
      for (const p of s.packets(c)) {
        for (const v of [p.amount, p.delay ?? 0, p.interval ?? 1, p.count ?? 1]) expect(Number.isFinite(v), `${hero}/${s.key}: ${v}`).toBe(true)
        expect(p.amount, `${hero}/${s.key}`).toBeGreaterThanOrEqual(0)
      }
      expect(c.warnings, `${hero}/${s.key}`).toEqual([])
    }
  }
})

test('direct burst spells use snapshot damage and projectile travel', () => {
  expect(packets('lion', 'lion_impale')[0]).toEqual({ amount: 300, delay: 300 / 2800, type: 'magical' })
  expect(packets('pudge', 'pudge_meat_hook')[0]).toEqual({ amount: 360, delay: 300 / 1600, type: 'pure' })
  expect(packets('legion_commander', 'legion_commander_overwhelming_odds')[0].amount).toBe(260)
  expect(packets('lich', 'lich_frost_nova')[0].amount).toBe(360)
  expect(packets('medusa', 'medusa_mystic_snake')[0].amount).toBe(240)
  expect(packets('furion', 'furion_wrath_of_nature')[0].amount).toBe(180)
})

test('Luna Eclipse respects single-target cap and Scepter beam cadence', () => {
  const base = packets('luna', 'luna_eclipse')[0]
  expect(base).toEqual({ amount: 300, delay: 0, type: 'magical', interval: 0.6, count: 5 })
  const upgraded = packets('luna', 'luna_eclipse', { scepterBlessing: true })[0]
  expect(upgraded.count).toBe(18)
  expect(upgraded.interval).toBe(0.3)
  expect(sum([upgraded])).toBe(5400)
})

test('discrete damage-over-time totals and impact delays are independent of the window', () => {
  const torrent = packets('kunkka', 'kunkka_torrent')[0]
  expect(torrent.count).toBe(7)
  expect(torrent.delay).toBe(1.6)
  expect(sum([torrent])).toBeCloseTo(320)
  const breath = packets('jakiro', 'jakiro_dual_breath')[0]
  expect(sum([breath])).toBe(400)
  expect(breath.delay).toBeCloseTo(300 / 1050 + 0.3)
  expect(breath.refresh).toBe('dual-breath')
  const edict = packets('leshrac', 'leshrac_diabolic_edict')[0]
  expect(edict.type).toBe('pure')
  expect(edict.delay).toBe(0)
  expect(sum([edict])).toBe(1200)
  expect(sum(packets('largo', 'largo_frogstomp'))).toBe(504)
})

test('channel spells occupy their duration and expose each damage tick', () => {
  const c = fixture('pudge')
  const dismember = spec('pudge', 'pudge_dismember')
  expect(dismember.channel(c)).toBe(2.75)
  const p = dismember.packets(c)[0]
  expect(p.delay).toBe(0)
  expect(p.count).toBe(6)
  expect(p.interval).toBe(0.55)
  expect(sum([p])).toBeCloseTo((120 + c.attributes[0] * 0.9) * 2.75)
  const pulverize = packets('primal_beast', 'primal_beast_pulverize')
  expect(pulverize.map(p => p.delay)).toEqual([0.75, 1.5, 2.25])
  expect(pulverize.map(p => p.amount)).toEqual([250, 310, 370])
})

test('fixed target health, mana and persistent stacks drive contextual spell damage', () => {
  expect(packets('lion', 'lion_finger_of_death', { heroState: { lion_finger_kills: 12 } })[0].amount).toBe(1150)
  expect(packets('necrolyte', 'necrolyte_reapers_scythe', { targetHealth: 2000, targetHealthPercent: 40 })[0].amount).toBe(1080)
  expect(packets('nyx_assassin', 'nyx_assassin_jolt', { targetMana: 1500 }, { recent_damage: 400 })[0].amount).toBe(660)
  expect(packets('phantom_assassin', 'phantom_assassin_fan_of_knives', { scepterBlessing: true, targetHealth: 3000 })[0].amount).toBe(900)
  expect(packets('meepo', 'meepo_poof')[0].amount).toBe(280)
})

test('spell talents and upgraded damage resolve through the shared snapshot operations', () => {
  const hero = data.heroes.find(h => h.key === 'pugna')
  const ability = hero.abilities.find(a => a.key === 'pugna_nether_blast')
  const bonus = ability.bonuses.blast_damage[0]
  const before = packets('pugna', ability.key)[0].amount
  const after = packets('pugna', ability.key, { heroState: { [bonus.name]: true } })[0].amount
  expect(after - before).toBe(bonus.value)
  const c = fixture('morphling', {}, {}, ['butterfly'])
  const strike = spec('morphling', 'morphling_adaptive_strike_agi').packets(c)[0]
  expect(strike.amount).toBeGreaterThan(packets('morphling', 'morphling_adaptive_strike_agi')[0].amount)
})

test('unsupported attack replays and stateful target immunity are explicit, not fictitious spell packets', () => {
  for (const [hero, key] of [['mars', 'mars_gods_rebuke'], ['phantom_assassin', 'phantom_assassin_stifling_dagger'], ['pangolier', 'pangolier_swashbuckle'], ['obsidian_destroyer', 'obsidian_destroyer_astral_imprisonment']]) {
    expect(spec(hero, key).packets).toBeUndefined()
    expect(spec(hero, key).unsupported).toBeTruthy()
    expect(spec(hero, key).defaultEnabled).toBe(false)
  }
})

test('charge talents use recharge timers without blocking the second stored charge', () => {
  for (const [hero, key, talent, cooldown] of [
    ['lich', 'lich_frost_shield', 'special_bonus_unique_lich_4', 15],
    ['muerta', 'muerta_dead_shot', 'special_bonus_unique_muerta_dead_shot_charges', 10],
    ['largo', 'largo_catchy_lick', 'special_bonus_unique_largo_8', 7],
  ]) {
    const ability = spec(hero, key)
    const normal = fixture(hero)
    const talented = fixture(hero, { heroState: { [talent]: true } })
    expect(ability.cooldown(normal)).toBe(cooldown)
    expect(talented.v(key, 'AbilityCharges')).toBe(2)
    expect(ability.cooldown(talented)).toBe(0)
    if (ability.chargeRestore) expect(ability.chargeRestore(talented)).toBe(cooldown)
  }
})

test('Blade Dance affects spin damage, while Fire Spirits and Ignite use their actual tick counts', () => {
  expect(sum(packets('juggernaut', 'juggernaut_blade_fury'))).toBeCloseTo(175 * 5 * 1.35)
  expect(sum(packets('juggernaut', 'juggernaut_blade_fury', { heroState: { juggernaut_blade_dance: 0 } }))).toBe(875)
  expect(packets('phoenix', 'phoenix_fire_spirits')[0].count).toBe(19)
  expect(sum(packets('phoenix', 'phoenix_fire_spirits'))).toBe(304)
  const ignite = packets('ogre_magi', 'ogre_magi_ignite')[0]
  expect(ignite.delay).toBe(0.3)
  expect(ignite.count).toBe(9)
  expect(sum([ignite])).toBe(450)
  expect(spec('ogre_magi', 'ogre_magi_ignite').unsupported(fixture('ogre_magi'))).toMatch(/Multicast/)
})

test('Dual Breath preserves its existing phase on refresh, while Frost Shield resets', () => {
  const breath = packets('jakiro', 'jakiro_dual_breath')[0]
  expect(breath.refreshMode).toBe('preserve-phase')
  expect(breath.refreshDelay).toBeCloseTo(300 / 1050 + 0.2)
  expect(breath.delay - breath.refreshDelay).toBeCloseTo(0.1)
  expect(breath.interval).toBe(0.5)
  expect(spec('jakiro', 'jakiro_dual_breath').unsupported).toBeUndefined()
  expect(packets('lich', 'lich_frost_shield')[0].refreshMode).not.toBe('preserve-phase')
})
