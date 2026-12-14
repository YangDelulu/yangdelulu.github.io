import { legacySnapshot as snapshot, legacyDefaults as defaults } from './dota-fixture.mjs'
import { test, expect } from '@playwright/test'
import { calculate, rankPurchases, talentBonus } from '../src/features/dota/model.ts'
import { burstDefaults, calculateBurst, linaRanks } from '../src/features/dota/burst.ts'
import { maintenanceWarnings } from '../src/features/dota/maintenance.ts'
import { heroControls, rankLimit } from '../src/features/dota/heroEngine.ts'
import { spellOrder, spellSupportRanks } from '../src/features/dota/spellBuild.ts'
import { talentSelected } from '../src/features/dota/talentSelection.ts'

const hero = key => snapshot.heroes.find(h => h.key === key)
const settings = { ...defaults, level: 18 }
const burst = { ...burstDefaults, window: 3 }
const issue = (scope, key, reason = `${scope}/${key}`) => ({ id: reason, scope, key, status: 'needs-review', reason })

test('removed known casts and support passives do not leave stale ranks or crash burst', () => {
  for (const [key, removed] of [['lina', 'lina_dragon_slave'], ['zuus', 'zuus_lightning_bolt'], ['ogre_magi', 'ogre_magi_multicast']]) {
    const h = { ...hero(key), abilities: hero(key).abilities.filter(a => a.key !== removed) }
    const r = calculateBurst(h, [], settings, { ...burst, ranks: { [removed]: 4 } })
    expect(Number.isFinite(r.total), key).toBe(true)
    expect(r.warnings.join(' ')).toContain('differ from the supported version')
    expect(rankLimit(h, removed, 30)).toBe(0)
    expect(spellOrder(h, burst).some(s => s.key === removed)).toBe(false)
    expect(spellSupportRanks(h).some(s => s.key === removed)).toBe(false)
    if (key === 'lina') expect(linaRanks(h, settings, burst).ranks[removed]).toBe(0)
    expect(rankPurchases(h, [], settings, snapshot.items)).toEqual([])
  }
})

test('new heroes and added skills fail closed until their models are reviewed', () => {
  const newSkill = { ...hero('zuus').abilities[0], key: 'zuus_new_damage', name: 'New damage spell' }
  for (const h of [{ ...hero('zuus'), key: 'new_hero', name: 'New Hero' }, { ...hero('zuus'), abilities: [...hero('zuus').abilities, newSkill] }]) {
    const r = calculateBurst(h, [], settings, burst)
    expect(Number.isFinite(r.total)).toBe(true)
    expect(r.warnings.join(' ')).toMatch(/no supported ability model|differ from the supported version/)
    expect(rankPurchases(h, [], settings, snapshot.items)).toEqual([])
  }
})

test('removing any individual roster skill leaves both calculators usable with review warnings', () => {
  for (const original of snapshot.heroes) for (const removed of original.abilities) {
    const h = { ...original, abilities: original.abilities.filter(a => a.key !== removed.key) }
    const context = `${h.key}/${removed.key}`
    const result = calculateBurst(h, [], settings, burst)
    expect(Number.isFinite(result.total), context).toBe(true)
    expect(result.warnings.join(' '), context).toContain('differ from the supported version')
  }
})

test('removed talents ignore stale settings, bonuses, and controls', () => {
  const key = 'special_bonus_unique_lina_2'
  const h = { ...hero('lina'), talents: hero('lina').talents.filter(t => t.key !== key) }
  const stale = { ...settings, level: 30, linaSpeedTalent: true, heroState: { [key]: true } }
  expect(talentSelected(h, stale, burst, key)).toBe(false)
  expect(talentBonus(h, 'lina_fiery_soul', 'fiery_soul_attack_speed_bonus', key)).toBe(0)
  expect(heroControls(h).some(c => c.key === key)).toBe(false)
  expect(calculateBurst(h, [], stale, burst).warnings.join(' ')).toContain('differ from the supported version')
})

test('patch review flags are scoped, accepted flags ignored, consumed upgrades included', () => {
  const h = hero('lina')
  const metadata = { issues: [issue('hero', 'zuus'), issue('hero', 'lina'), issue('item', 'radiance'), { ...issue('global', undefined), status: 'accepted' }] }
  expect(maintenanceWarnings(h, [], settings, metadata)).toEqual(['This hero’s abilities are only partially modeled.'])
  expect(maintenanceWarnings(h, [snapshot.items.find(i => i.key === 'radiance')], settings, metadata)).toHaveLength(2)
  expect(maintenanceWarnings(hero('axe'), [], settings, metadata)).toEqual([])
  for (const [flag, key] of [['scepterBlessing', 'ultimate_scepter'], ['shard', 'aghanims_shard'], ['consumedMoon', 'moon_shard']]) {
    expect(maintenanceWarnings(h, [], { ...settings, [flag]: true }, { issues: [issue('item', key)] })).toHaveLength(1)
  }
  expect(maintenanceWarnings(h, [], settings, { issues: [issue('global', undefined, 'Combat rule changed')] })).toEqual(['Some combat rules are only partially modeled.'])
})

test('snapshot review flags propagate to both engines and block only affected purchase candidates', () => {
  const previous = snapshot.maintenance
  try {
    snapshot.maintenance = { issues: [issue('item', 'radiance', 'Burn was reworked')] }
    const h = hero('lina')
    const radiance = snapshot.items.find(i => i.key === 'radiance')
    const sword = snapshot.items.find(i => i.key === 'broadsword')
    expect(calculate(h, [], settings).warnings).toEqual([])
    for (const result of [calculate(h, [radiance], settings), calculateBurst(h, [radiance], settings, burst),
      calculateBurst(hero('zuus'), [radiance], settings, burst)]) {
      expect(result.warnings).toContain('This item’s effects are only partially modeled.')
      expect(result.warnings.join(' ')).not.toMatch(/review|Burn was reworked/i)
    }
    expect(rankPurchases(h, [], settings, [radiance, sword]).map(p => p.item.key)).toEqual(['broadsword'])
    snapshot.maintenance = { issues: [issue('global', undefined, 'Combat rule changed')] }
    expect(rankPurchases(h, [], settings, [sword])).toEqual([])
  } finally {
    if (previous === undefined) delete snapshot.maintenance
    else snapshot.maintenance = previous
  }
})
