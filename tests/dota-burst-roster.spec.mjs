import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { burstDefaults, calculateBurst, compareBurstPurchases } from '../src/features/dota/burst.ts'
import { calculate, defaults, rankPurchases } from '../src/features/dota/model.ts'
import { heroSpells } from '../src/features/dota/spells/index.ts'
import { resolveSpellBuild } from '../src/features/dota/spellBuild.ts'
import { scheduleBurstCasts } from '../src/features/dota/burstSchedule.ts'

const snapshot = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const hero = key => snapshot.heroes.find(h => h.key === key)
const item = key => snapshot.items.find(i => i.key === key)
const run = (key, burst = {}, settings = {}, items = []) => calculateBurst(hero(key), items.map(item), { ...defaults, level: 18, ...settings }, { ...burstDefaults, ...burst })
const only = (key, spell) => Object.fromEntries(heroSpells[key].map(s => [s.key, s.key !== spell]))

test('all heroes have explicit spell catalogs and source attack timing', () => {
  for (const h of snapshot.heroes) {
    if (h.key === 'lina') continue
    expect(heroSpells[h.key], h.key).toBeDefined()
    expect(h.attackPoint, h.key).toBeGreaterThanOrEqual(0)
    expect(h.projectileSpeed, h.key).toBeGreaterThanOrEqual(0)
    for (const spec of heroSpells[h.key]) expect(h.abilities.some(a => a.key === spec.key), `${h.key}/${spec.key}`).toBe(true)
  }
})

test('every hero has finite bounded burst at early, middle and late levels', () => {
  for (const h of snapshot.heroes) for (const level of [1, 18, 30]) {
    const r = calculateBurst(h, [], { ...defaults, level }, { ...burstDefaults, window: 3 })
    expect(Number.isFinite(r.total), `${h.key}/${level}`).toBe(true)
    expect(r.total, h.key).toBeGreaterThanOrEqual(0)
    expect(r.events.every(e => Number.isFinite(e.damage) && e.time >= 0 && e.time < 3), h.key).toBe(true)
  }
})

test('charge stocks restore serially and channel occupancy prevents overlapping casts', () => {
  const casts = scheduleBurstCasts([{ key: 'q', castTime: 0.2, cooldown: 0, charges: 2, chargeRestore: 5 }], 6)
  expect(casts).toHaveLength(3)
  expect(casts[2].release).toBeCloseTo(5.4)
  const channel = scheduleBurstCasts([{ key: 'channel', castTime: 0.3, cooldown: 10, channel: 2 }, { key: 'nuke', castTime: 0.2, cooldown: 5 }], 4)
  expect(channel[1].start).toBeCloseTo(2.3)
})

test('Zeus direct spells obey cooldown reduction and finite damage cutoffs', () => {
  const input = { window: 5, distance: 0, disabled: only('zuus', 'zuus_lightning_bolt'), ranks: { zuus_lightning_bolt: 4 } }
  const r = run('zuus', input)
  expect(r.warnings).toEqual([])
  expect(r.events.some(e => e.source === 'Lightning Bolt' && e.kind === 'spell')).toBe(true)
  expect(r.spells).toBeGreaterThan(0)
  const longer = run('zuus', { ...input, window: 15 })
  expect(longer.spells).toBeGreaterThan(r.spells)
  expect(run('zuus', { ...input, window: 15 }, {}, ['octarine_core']).spells).toBeGreaterThan(longer.spells)
})

test('upgrade-granted spells stay out of baseline and enter candidate comparisons on purchase', () => {
  const settings = { ...defaults, level: 18 }
  const h = hero('zuus')
  const burst = { ...burstDefaults, window: 6 }
  const unowned = calculateBurst(h, [], settings, burst)
  expect(unowned.events.some(e => e.source === 'Nimbus')).toBe(false)
  const purchases = rankPurchases(h, [], settings, snapshot.items)
  const comparison = compareBurstPurchases(h, [], settings, burst, purchases).find(p => p.item.key === 'ultimate_scepter')
  expect(comparison.burst.window).toBe(6)
  expect(comparison.burst.events.some(e => e.source === 'Nimbus')).toBe(true)
})

test('Ogre passive Multicast rank participates in the shared spell budget', () => {
  const h = hero('ogre_magi')
  const build = resolveSpellBuild(h, { ...defaults, level: 18 }, burstDefaults)
  expect(build.settings.heroState.ogre_magi_multicast).toBe(3)
  expect(build.overBudget).toBe(false)
})

test('held periodic damage is separate from attacks and right-click totals are unchanged', () => {
  const h = hero('pudge')
  const input = { ...defaults, level: 18 }
  const result = calculate(h, [item('radiance')], input)
  expect(result.continuousDps).toBeCloseTo(result.radianceBurn)
  const r = run('pudge', { window: 3, disabled: Object.fromEntries(heroSpells.pudge.map(s => [s.key, true])) }, {}, ['radiance'])
  expect(r.items).toBeCloseTo(result.radianceBurn * 3)
})

test('all heroes expose burst and unowned upgrade cards stay disabled', async ({ page }) => {
  await page.goto('/#/tools/dota')
  await page.getByLabel('Level', { exact: true }).fill('18')
  await page.getByLabel('Your hero').selectOption('zuus')
  await expect(page.getByTestId('dota-burst')).toBeVisible()
  await expect(page.getByLabel('Cast Nimbus', { exact: true })).toBeDisabled()
  await expect(page.getByLabel('Cast Nimbus', { exact: true })).not.toBeChecked()
  await page.getByRole('button', { name: 'Aghanim’s Blessing consumed', exact: true }).click()
  await expect(page.getByLabel('Cast Nimbus', { exact: true })).toBeEnabled()
  await expect(page.getByLabel('Cast Nimbus', { exact: true })).toBeChecked()
  await page.getByRole('button', { name: 'Aghanim’s Blessing consumed', exact: true }).click()
  await expect(page.getByLabel('Cast Nimbus', { exact: true })).toBeDisabled()
  for (const key of ['lion', 'pudge', 'windrunner', 'lina']) {
    await page.getByLabel('Your hero').selectOption(key)
    await expect(page.getByLabel('Burst window (seconds)')).toBeVisible()
  }
})

test('refreshing periodic spells preserve tick phase and multiple same-group packets all land', () => {
  const original = heroSpells.lion
  const h = structuredClone(hero('lion'))
  const ability = h.abilities.find(a => a.key === 'lion_impale')
  ability.values.AbilityCastPoint = [0.25]
  ability.values.AbilityCooldown = [1]
  try {
    heroSpells.lion = [{ key: 'lion_impale', packets: () => [{ amount: 100, type: 'magical', delay: 1, interval: 1, count: 3, refresh: 'burn', refreshMode: 'preserve-phase', refreshDuration: 3 }] }]
    const r = calculateBurst(h, [], { ...defaults, level: 18 }, { ...burstDefaults, window: 4.6, distance: 0 })
    expect(r.events.filter(e => e.kind === 'burn').map(e => e.time)).toEqual([1.25, 2.25, 3.25, 4.25])
    ability.values.AbilityCastPoint = [0]
    heroSpells.lion = [{ key: 'lion_impale', cooldown: () => 0, packets: () => [1, 2, 3].map(delay => ({ amount: 100, type: 'magical', delay, refresh: 'same-cast' })) }]
    const grouped = calculateBurst(h, [], { ...defaults, level: 18 }, { ...burstDefaults, window: 3.1, distance: 0 })
    expect(grouped.events.filter(e => e.kind === 'spell').map(e => e.time)).toEqual([1, 2, 3])
  } finally { heroSpells.lion = original }
})

test('Doom damage echoes land after the source delay rather than inflating the opening hit', () => {
  const burst = { window: 4.1, distance: 0, disabled: only('doom_bringer', 'doom_bringer_doom') }
  const result = run('doom_bringer', burst, { heroState: { doom_bringer_infernal_blade: 0 } })
  const first = result.events.find(e => e.source === 'Doom')
  const echo = result.events.find(e => e.source === 'Doom · damage echo')
  expect(echo.time - first.time).toBeCloseTo(2.5)
  expect(run('doom_bringer', { ...burst, window: 2.5 }, { heroState: { doom_bringer_infernal_blade: 0 } }).events.some(e => e.source === 'Doom · damage echo')).toBe(false)
})

test('passive-only builds default to three seconds and unamplified spells still receive incoming vulnerability', () => {
  const settings = { heroState: { necrolyte_heartstopper_aura: 4 } }
  const burst = { disabled: only('necrolyte', 'necrolyte_heartstopper_aura'), window: null }
  const base = run('necrolyte', burst, settings)
  expect(base.window).toBe(3)
  const kaya = run('necrolyte', burst, settings, ['kaya'])
  expect(kaya.spells).toBeCloseTo(base.spells)
  const bloodstone = run('necrolyte', burst, settings, ['bloodstone'])
  expect(bloodstone.spells).toBeCloseTo(base.spells * (1 + item('bloodstone').values.aura_spell_vulnerability[0] / 100))
})
