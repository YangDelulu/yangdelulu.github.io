import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { burstDefaults, calculateBurst, compareBurstPurchases, linaRanks, linaSpells } from '../src/features/dota/burst.ts'
import { calculate, defaults, rankPurchases } from '../src/features/dota/model.ts'
import { recommendedBurstWindow } from '../src/features/dota/burstWindow.ts'
import { scheduleBurstCasts } from '../src/features/dota/burstSchedule.ts'

const snapshot = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const lina = snapshot.heroes.find(h => h.key === 'lina')
const item = key => snapshot.items.find(i => i.key === key)
const run = (settings = {}, burst = {}, keys = []) => calculateBurst(lina, keys.map(item), { ...defaults, ...settings }, { ...burstDefaults, ...burst })
const noSpells = Object.fromEntries(linaSpells.map(key => [key, true]))

test('default duration fits the last direct impact and falls back to three seconds for unknown timing', () => {
  expect(recommendedBurstWindow([{ impact: 0.5 }, { impact: 1.35 }]).window).toBe(1.36)
  expect(recommendedBurstWindow([{ impact: 0.55 }]).window).toBe(0.56)
  expect(recommendedBurstWindow([{ impact: 4.5 }]).window).toBe(4.51)
  expect(recommendedBurstWindow([{}]).window).toBe(3)
  expect(recommendedBurstWindow([{ impact: NaN }]).window).toBe(3)
  expect(recommendedBurstWindow([]).window).toBe(3)
})

test('Lina defaults to her opening combo timing without waiting for burn ticks', () => {
  expect(burstDefaults.window).toBeNull()
  expect(run().window).toBe(0.61)
  expect(run({ level: 18 }).window).toBe(1.36)
  expect(run().windowReason).toMatch(/combo to land/)
  expect(run({}, { window: 12 }).window).toBe(12)
  expect(run({ level: 25 }, { window: 2, burnTalent: true }, ['yasha_and_kaya']).window).toBe(2)
  expect(run({}, { disabled: noSpells }).windowReason).toMatch(/No spells/)
  expect(run({}, { disabled: noSpells }, ['dagon']).window).toBe(3)
  expect(run({}, { disabled: noSpells }, ['radiance']).window).toBe(3)
  const missing = structuredClone(lina)
  delete missing.abilities.find(a => a.key === 'lina_dragon_slave').values.AbilityCastPoint
  expect(calculateBurst(missing, [], defaults, burstDefaults).window).toBe(3)
})

test('purchase comparisons freeze the baseline duration even when cast speed changes the recommendation', () => {
  const settings = { ...defaults, level: 18 }
  const base = calculateBurst(lina, [], settings, burstDefaults)
  const purchases = rankPurchases(lina, [], settings, snapshot.items)
  const quicker = compareBurstPurchases(lina, [], settings, burstDefaults, purchases).find(p => p.item.key === 'yasha_and_kaya')
  expect(quicker.burst.window).toBe(base.window)
  expect(quicker.burst.defaultWindow).toBeLessThan(base.window)
  expect(calculateBurst(lina, quicker.inventory, settings, burstDefaults).window).toBe(quicker.burst.defaultWindow)
})

test('one Dragon Slave includes only burn ticks before the cutoff, with no double amplification', () => {
  const result = run({}, { distance: 0, window: 3 })
  expect(result.warnings).toEqual([])
  expect(result.events.filter(e => e.kind === 'spell')).toEqual([{ time: 0.35, source: 'Dragon Slave', damage: 65 * 0.75, kind: 'spell' }])
  const burn = result.events.filter(e => e.kind === 'burn')
  expect(burn.map(e => e.time)).toEqual([1.35, 2.35])
  expect(result.spells).toBeCloseTo(65 * 0.75 * 1.32)
  expect(run({}, { distance: 0, window: 3 }, ['kaya']).spells).toBeCloseTo(result.spells * 1.1)
  expect(run({ resistance: 100 }, { distance: 0 }).spells).toBe(0)
})

test('impact and burn ticks exactly at the cutoff are excluded', () => {
  expect(run({}, { distance: 0, window: 0.35 }).spells).toBe(0)
  expect(run({}, { distance: 0, window: 0.351 }).spells).toBeCloseTo(48.75)
  expect(run({}, { distance: 0, window: 1.35 }).spells).toBeCloseTo(48.75)
  expect(run({}, { distance: 0, window: 1.351 }).spells).toBeCloseTo(48.75 * 1.16)
})

test('cast delays overlap, spell order changes early damage, and attacks wait for casting', () => {
  const settings = { level: 18 }
  const result = run(settings, { window: 1.2, distance: 0 })
  expect(result.events.filter(e => e.kind === 'spell').map(e => [e.source, e.time])).toEqual([
    ['Dragon Slave', 0.35],
  ])
  expect(result.attackCount).toBe(0)
  const reordered = run(settings, { window: 1.2, distance: 0, order: ['lina_laguna_blade', 'lina_dragon_slave', 'lina_light_strike_array'] })
  expect(reordered.spells).toBeGreaterThan(result.spells)
  expect(reordered.events.find(e => e.source === 'Laguna Blade').time).toBeCloseTo(0.55)
})

test('ordinary attacks count discrete releases and projectile travel, not DPS multiplied by free time', () => {
  const result = run({}, { disabled: noSpells, window: 3, distance: 300 })
  const hits = result.events.filter(e => e.kind === 'attack')
  expect(hits).toHaveLength(2)
  expect(hits[0].time).toBeCloseTo(0.65 / 1.21 + 0.3)
  expect(hits[1].time - hits[0].time).toBeCloseTo(1.6 / 1.21)
  expect(result.total).toBeCloseTo(106)
  expect(run({}, { disabled: noSpells, window: 0.6, distance: 300 }).attackCount).toBe(0)
  expect(run({}, { disabled: noSpells, window: 0.6, distance: 0 }).attackCount).toBe(1)
})

test('automatic spell ranks share the skill-point budget with Fiery Soul and attributes; talents are separate', () => {
  expect(linaRanks(lina, defaults, burstDefaults).ranks).toEqual({ lina_laguna_blade: 0, lina_dragon_slave: 1, lina_light_strike_array: 0 })
  const settings = { ...defaults, level: 6, fierySoul: 2 }
  expect(linaRanks(lina, settings, burstDefaults).ranks).toEqual({ lina_laguna_blade: 1, lina_dragon_slave: 3, lina_light_strike_array: 0 })
  expect(run(settings, { ranks: { lina_dragon_slave: 3, lina_light_strike_array: 3, lina_laguna_blade: 1 } }).warnings.join(' ')).toMatch(/skill points/)
  expect(run({ level: 25, linaCritTalent: true }, { burnTalent: true }).warnings.join(' ')).toMatch(/one level-25 talent/)
})

test('spell damage talents, cast-speed items and the Slow Burn duration talent use source values', () => {
  const settings = { level: 25 }
  const normal = run(settings, { distance: 0, window: 7 })
  const lsa = run(settings, { distance: 0, window: 7, lsaTalent: true })
  expect(lsa.spells - normal.spells).toBeCloseTo(110 * 0.75 * 1.64)
  const extraBurn = run(settings, { distance: 0, window: 7, burnTalent: true })
  expect(extraBurn.spells - normal.spells).toBeCloseTo((245 + 215 + 760) * 0.75 * 0.16)
  const quicker = run({ level: 18 }, { distance: 0 }, ['yasha_and_kaya'])
  expect(quicker.events.find(e => e.source === 'Laguna Blade').time).toBeCloseTo(1.1 * 0.75 + 0.25)
})

test('Scepter amplification is ownership gated and never double-applied to Slow Burn', () => {
  const base = run({ level: 18 }, { distance: 0 })
  expect(run({ level: 18, linaFlameCloak: true }, { distance: 0 }).spells).toBeCloseTo(base.spells)
  const upgraded = run({ level: 18, linaFlameCloak: true, scepterBlessing: true }, { distance: 0 })
  expect(upgraded.spells).toBeCloseTo(base.spells * 1.35)
})

test('spell hits build Fiery Soul and Laguna Shard increases attack output without changing spell damage', () => {
  const settings = { level: 18, fierySoul: 4, fieryStacks: 0 }
  const normal = run(settings, { distance: 0, window: 3 })
  const shard = run({ ...settings, shard: true }, { distance: 0, window: 3 })
  expect(shard.spells).toBeCloseTo(normal.spells)
  expect(shard.attackCount).toBeGreaterThan(normal.attackCount)
  expect(normal.attackCount).toBeGreaterThanOrEqual(run({ ...settings, fierySoul: 0 }, { distance: 0, window: 3 }).attackCount)
})

test('Dagon fires once in a short window, has no Slow Burn, respects its toggle and leaves right-click DPS unchanged', () => {
  const on = run({}, { distance: 0 }, ['dagon_5'])
  const offSettings = { itemStates: { dagon_5: { active: false } } }
  const off = run(offSettings, { distance: 0 }, ['dagon_5'])
  expect(on.total - off.total).toBeCloseTo(800 * 0.75)
  expect(on.events.filter(e => e.source === 'Dagon')).toHaveLength(1)
  expect(on.events.filter(e => e.kind === 'burn').every(e => e.source.startsWith('Dragon Slave'))).toBe(true)
  expect(calculate(lina, [item('dagon_5')], defaults).dps).toBe(calculate(lina, [item('dagon_5')], { ...defaults, ...offSettings }).dps)
})

test('Radiance runs through casting and expected attack procs are counted once per landed attack', () => {
  const result = run({}, { distance: 0, window: 3 }, ['radiance'])
  expect(result.items).toBeCloseTo(45 * 3)
  const procs = run({}, { disabled: noSpells }, ['javelin'])
  expect(procs.items).toBeCloseTo(procs.attackCount * 0.25 * 60 * 0.75)
})

test('unsupported burst effects and self-silence withhold burst rankings without deleting DPS rows', () => {
  const purchases = rankPurchases(lina, [], defaults, snapshot.items)
  const compared = compareBurstPurchases(lina, [], defaults, burstDefaults, purchases)
  expect(compared.find(p => p.item.key === 'witch_blade').burstDelta).toBeNull()
  expect(compared.find(p => p.item.key === 'mask_of_madness').burstDelta).toBeNull()
  expect(compared.find(p => p.item.key === 'dagon').burstDelta).toBeGreaterThanOrEqual(300)
  expect(run({}, { disabled: noSpells }, ['mask_of_madness']).warnings).toEqual([])
})

test('burst efficiency uses net recipe cost and the same fixed dummy and combo', () => {
  const inventory = [item('dagon')]
  const settings = { ...defaults, armor: 15, resistance: 40 }
  const purchases = rankPurchases(lina, inventory, settings, snapshot.items)
  const upgraded = compareBurstPurchases(lina, inventory, settings, burstDefaults, purchases).find(p => p.item.key === 'dagon_2')
  expect(upgraded.consumed.map(i => i.key)).toEqual(['dagon'])
  expect(upgraded.cost).toBe(item('dagon_2').cost - item('dagon').cost)
  const base = calculateBurst(lina, inventory, settings, burstDefaults)
  expect(upgraded.burstDelta).toBeCloseTo(upgraded.burst.total - base.total)
  expect(upgraded.burstEfficiency).toBeCloseTo(upgraded.burstDelta * 1000 / upgraded.cost)
})

test('Lina UI compares burst, sorts items, keeps detail controls independent and shows burst for other heroes', async ({ page }) => {
  await page.goto('/#/tools/dota')
  await page.getByLabel('Level', { exact: true }).fill('18')
  await expect(page.getByTestId('dota-burst')).not.toHaveText('—')
  const dps = await page.getByTestId('dota-dps').textContent()
  const initial = await page.getByTestId('dota-burst').textContent()
  await page.getByLabel('Burst window (seconds)').fill('2')
  await expect(page.getByTestId('dota-burst')).not.toHaveText(initial)
  await expect(page.getByTestId('dota-dps')).toHaveText(dps)
  await expect(page.getByRole('columnheader', { name: '+Burst (2s)' })).toBeVisible()
  await page.getByLabel('Sort items').selectOption('burstEfficiency')
  await page.getByLabel('Search items').fill('Dagon')
  await page.getByRole('button', { name: 'Details for Dagon', exact: true }).first().click()
  await expect(page.getByRole('region', { name: 'Burst purchase comparison' })).toContainText('Extra burst / 1,000 gold')
  await page.getByRole('button', { name: 'Close item details' }).click()
  await expect(page.getByRole('button', { name: 'Empty inventory slot 1' })).toBeVisible()
  await page.getByLabel('Your hero').selectOption('windrunner')
  await expect(page.locator('.dota-burst-controls')).toHaveCount(1)
  await expect(page.getByTestId('dota-burst')).toHaveCount(1)
})

test('burst controls and item table remain usable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/tools/dota')
  await expect(page.locator('.dota-burst-controls')).toBeVisible()
  await page.getByLabel('Cast Dragon Slave later').click()
  await page.getByLabel('Cast Dragon Slave', { exact: true }).uncheck()
  await expect(page.getByTestId('dota-burst')).not.toHaveText('—')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('one duration input shows the default, keeps manual edits during builds and resets for a new hero', async ({ page }) => {
  await page.goto('/#/tools/dota')
  const duration = page.getByLabel('Burst window (seconds)')
  await expect(duration).toHaveValue('0.61')
  await expect(page.locator('.dota-burst-window button')).toHaveCount(0)
  await expect(page.locator('.dota-burst-window-note')).toContainText('Default 0.61s')
  await duration.fill('12')
  await page.getByLabel('Cast Dragon Slave', { exact: true }).uncheck()
  await page.getByLabel('Level', { exact: true }).fill('18')
  await expect(duration).toHaveValue('12')
  await page.getByLabel('Your hero').selectOption('windrunner')
  await page.getByLabel('Your hero').selectOption('lina')
  await expect(duration).toHaveValue('1.36')
})

test('scheduler completes the opening combo and uses release-based cooldowns with stable priority', () => {
  const actions = [{ key: 'q', castTime: 0.25, cooldown: 0.5 }, { key: 'w', castTime: 1, cooldown: 2 }]
  expect(scheduleBurstCasts(actions, 3)).toEqual([
    { key: 'q', start: 0, release: 0.25 }, { key: 'w', start: 0.25, release: 1.25 },
    { key: 'q', start: 1.25, release: 1.5 }, { key: 'q', start: 2, release: 2.25 },
    { key: 'q', start: 2.75, release: 3 },
  ])
  expect(scheduleBurstCasts([{ key: 'unknown', castTime: 0, cooldown: 0 }], 120)).toHaveLength(1)
})

test('long windows recast spells, clip final casts and apply cooldown reduction before scheduling', () => {
  const burst = { window: 10, distance: 0, disabled: { lina_light_strike_array: true, lina_laguna_blade: true } }
  const settings = { level: 18 }
  const hits = result => result.events.filter(e => e.kind === 'spell').map(e => e.time)
  const base = run(settings, burst)
  expect(hits(base)[0]).toBeCloseTo(0.35)
  expect(hits(base)[1]).toBeCloseTo(8.7)
  expect(base.mana).toBe(240)
  expect(base.spells).toBeCloseTo(245 * 0.75 * (1.64 + 1.16))
  expect(base.attackCount).toBeGreaterThan(0)
  expect(base.events.every(e => e.time < 10)).toBe(true)
  expect(hits(run(settings, { ...burst, window: 8.7 }))).toHaveLength(1)
  expect(hits(run(settings, { ...burst, window: 8.701 }))).toHaveLength(2)
  expect(hits(run(settings, burst, ['octarine_core']))[1]).toBeCloseTo(6.7)
  expect(hits(run(settings, { ...burst, dragonCooldownTalent: true }))[1]).toBeCloseTo(5.7)
  expect(hits(run(settings, { ...burst, dragonCooldownTalent: true }, ['octarine_core']))[1]).toBeCloseTo(4.45)
  expect(hits(run(settings, burst, ['yasha_and_kaya']))[1]).toBeCloseTo(8.525)
  // Windups cannot release during a cast, including the recast from 8.35–8.7s.
  const releases = base.events.filter(e => e.kind === 'attack').map(e => e.time)
  expect(releases.every(t => !(t >= 8.35 && t < 8.7))).toBe(true)
})

test('Laguna cooldown talent enables another ultimate and consumes a legal talent point', () => {
  const burst = { window: 40, distance: 0, disabled: { lina_light_strike_array: true, lina_dragon_slave: true } }
  expect(run({ level: 20 }, burst).events.filter(e => e.source === 'Laguna Blade')).toHaveLength(1)
  const reduced = run({ level: 20 }, { ...burst, lagunaCooldownTalent: true })
  const impacts = reduced.events.filter(e => e.source === 'Laguna Blade')
  expect(impacts).toHaveLength(2)
  expect(impacts[1].time).toBeCloseTo(30.85)
  expect(run({ level: 20, linaSpeedTalent: true }, { ...burst, lagunaCooldownTalent: true }).warnings.join(' ')).toMatch(/one level-20 talent/)
  expect(run({ level: 18, linaDamageTalent: true }, { dragonCooldownTalent: true }).warnings.join(' ')).toMatch(/one level-10 talent/)
})

test('Dagon repeats on cooldown without interrupting attacks or generating Slow Burn', () => {
  const burst = { window: 15.01, disabled: noSpells, distance: 0 }
  const on = run({}, burst, ['dagon_5'])
  const off = run({ itemStates: { dagon_5: { active: false } } }, burst, ['dagon_5'])
  expect(on.events.filter(e => e.source === 'Dagon').map(e => e.time)).toEqual([0, 15])
  expect(on.events.filter(e => e.kind === 'burn')).toHaveLength(0)
  expect(on.attackCount).toBe(off.attackCount)
  expect(on.mana).toBe(400)
  expect(run({}, { ...burst, window: 15 }, ['dagon_5']).items).toBe(600)
  expect(run({}, { ...burst, window: 12 }, ['dagon_5', 'octarine_core']).events.filter(e => e.source === 'Dagon').map(e => e.time)).toEqual([0, 11.25])
})

test('long fights expire generated Fiery Soul and Shard buffs, and remain finite at the duration limit', () => {
  const burst = { window: 25, distance: 0, disabled: { lina_light_strike_array: true, lina_dragon_slave: true } }
  const result = run({ level: 18, fierySoul: 4, fieryStacks: 0, shard: true }, burst)
  const hits = result.events.filter(e => e.kind === 'attack')
  const intervals = hits.slice(1).map((hit, index) => ({ time: hit.time, gap: hit.time - hits[index].time }))
  expect(intervals.find(i => i.time > 20).gap).toBeGreaterThan(intervals.find(i => i.time > 10).gap)
  expect(intervals.find(i => i.time > 10).gap).toBeGreaterThan(intervals.find(i => i.time > 2).gap)
  const longest = run({ level: 30, fierySoul: 4 }, { window: 120 }, ['octarine_core', 'dagon_5'])
  expect(Number.isFinite(longest.total)).toBe(true)
  expect(longest.events.every(e => e.time >= 0 && e.time < 120)).toBe(true)
  expect(longest.events.filter(e => e.source === 'Laguna Blade').length).toBeGreaterThan(1)
})


test('casts cancel attack windups but allow recovery and projectiles to finish', () => {
  const quick = structuredClone(lina)
  quick.abilities.find(a => a.key === 'lina_dragon_slave').values.AbilityCooldown = [1]
  const result = calculateBurst(quick, [], defaults, { ...burstDefaults, distance: 0, window: 3 })
  const hits = result.events.filter(e => e.kind === 'attack')
  expect(hits).toHaveLength(2)
  expect(hits[0].time).toBeCloseTo(0.35 + 0.65 / 1.21)
  expect(hits[1].time).toBeCloseTo(1.7 + 0.65 / 1.21)
  expect(result.mana).toBe(180) // The third cast has not finished at the cutoff.
  const flying = calculateBurst(quick, [], defaults, { ...burstDefaults, distance: 600, window: 3 })
  expect(flying.events.find(e => e.kind === 'attack').time).toBeCloseTo(hits[0].time + 0.6)
})
