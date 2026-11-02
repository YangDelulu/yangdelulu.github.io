import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { calculate, defaults, rankPurchases } from '../src/features/dota/model.ts'
import { createHeroContext, heroControls } from '../src/features/dota/heroEngine.ts'
import { heroSpells } from '../src/features/dota/spells/index.ts'
import { burstDefaults, calculateBurst } from '../src/features/dota/burst.ts'
import { recommendedTarget, targetHealth, targetMana } from '../src/features/dota/target.ts'
import { attackPoison } from '../src/features/dota/attackPoison.ts'

const data = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const hero = key => data.heroes.find(h => h.key === key)
const item = key => data.items.find(i => i.key === key)
const calc = (key, items = [], settings = {}) => calculate(hero(key), items.map(item), { ...defaults, ...settings })

test('resource estimates advance with level or gold and sanitize manual pool boundaries', () => {
  expect(recommendedTarget(1, 0)).toMatchObject({ health: 600, mana: 300 })
  expect(recommendedTarget(18, 0)).toMatchObject({ health: 2300, mana: 1000 })
  expect(recommendedTarget(1, 10000)).toEqual(recommendedTarget(18, 0))
  expect(recommendedTarget(30, 30000)).toMatchObject({ health: 4000, mana: 1800 })
  for (let level = 2; level <= 30; level++) {
    for (const field of ['health', 'mana']) expect(recommendedTarget(level, 0)[field]).toBeGreaterThanOrEqual(recommendedTarget(level - 1, 0)[field])
  }
  expect(targetHealth({ targetHealth: 4000, targetHealthPercent: 25 })).toEqual({ maximum: 4000, current: 1000, missing: 3000 })
  expect(targetHealth({ targetHealth: -10, targetHealthPercent: 150 })).toEqual({ maximum: 1, current: 1, missing: 0 })
  expect(targetHealth({ targetHealth: NaN, targetHealthPercent: Infinity })).toEqual({ maximum: 2000, current: 2000, missing: 0 })
  expect(targetMana({ ...defaults, targetMana: 1500, targetManaPercent: 40 })).toEqual({ maximum: 1500, current: 600, missing: 900 })
  expect(targetMana({ ...defaults, targetMana: 0 })).toEqual({ maximum: 0, current: 0, missing: 0 })
  expect(targetMana({ ...defaults, replenishingMana: false })).toEqual({ maximum: 1000, current: 0, missing: 1000 })
})

test('Miasma scales from max HP, applies mitigation/amplification once, and never stacks', () => {
  const small = calc('lina', ['hydras_breath'], { targetHealth: 2000 })
  const large = calc('lina', ['hydras_breath'], { targetHealth: 4000, targetHealthPercent: 10, armor: 100 })
  expect(small.hydraBurn).toBeCloseTo(37.5)
  expect(large.hydraBurn).toBeCloseTo(75)
  expect(calc('lina', ['hydras_breath', 'moon_shard']).hydraBurn).toBeCloseTo(small.hydraBurn)
  expect(calc('lina', ['hydras_breath', 'hydras_breath']).hydraBurn).toBeCloseTo(small.hydraBurn)
  expect(calc('lina', ['hydras_breath', 'kaya']).hydraBurn).toBeCloseTo(41.25)
  expect(calc('lina', ['hydras_breath'], { resistance: 100 }).hydraBurn).toBe(0)
  expect(calc('lina', ['hydras_breath', 'radiance']).magical).toBeCloseTo((50 + 60) * 0.75)
  expect(small.warnings.join(' ')).toContain('Polycephaly')
  expect(calc('sven', ['hydras_breath']).warnings).toEqual([])
  // Sparse attacks can maintain poison for only part of each attack cycle.
  const slowHero = { ...hero('sven'), bat: 20 }
  const slow = calculate(slowHero, [item('hydras_breath')], defaults)
  expect(slow.hydraBurn).toBeCloseTo(50 * 3 * slow.attacksPerSecond * 0.75)
})

test('purchase comparisons hold dummy HP and MP fixed for every candidate', () => {
  const settings = { ...defaults, targetHealth: 4000, targetMana: 2000 }
  const purchases = rankPurchases(hero('sven'), [], settings, [item('hydras_breath'), item('diffusal_blade')])
  for (const purchase of purchases) {
    const expected = calculate(hero('sven'), [purchase.item], settings).dps - calculate(hero('sven'), [], settings).dps
    expect(purchase.delta).toBeCloseTo(expected)
  }
  expect(purchases.map(p => p.item.key)).toContain('hydras_breath')
})

test('hero and spell damage use shared maximum, current and missing resources', () => {
  const h = hero('zuus')
  const high = calc('zuus', [], { targetHealth: 4000, targetHealthPercent: 50 })
  const low = calc('zuus', [], { targetHealth: 4000, targetHealthPercent: 25 })
  expect(high.magical).toBeCloseTo(low.magical * 2)
  const ctx = createHeroContext(h, [], { ...defaults, targetHealth: 4000, targetHealthPercent: 25 }, high.attributes)
  expect(ctx.targetCurrentHealth).toBe(1000)
  expect(ctx.targetMissingHealth).toBe(3000)
  for (const key of ['bloodseeker', 'doom_bringer', 'jakiro', 'life_stealer', 'winter_wyvern', 'zuus', 'antimage', 'viper']) {
    expect(heroControls(hero(key)).filter(c => c.type === 'number' && /(?:dummy|target).*health|dummy maximum mana/i.test(c.label))).toEqual([])
  }
  for (const specs of Object.values(heroSpells)) {
    expect(specs.flatMap(s => s.inputs ?? []).filter(i => /target.*(?:health|mana)|missingMana|missing_health/i.test(i.key))).toEqual([])
  }
})

test('mana burn is bounded by held current MP and zero MP contributes no damage', () => {
  const noMana = calc('lina', ['diffusal_blade'], { targetMana: 0 })
  const tenMana = calc('lina', ['diffusal_blade'], { targetMana: 100, targetManaPercent: 10 })
  expect((tenMana.physical - noMana.physical) / tenMana.attacksPerSecond).toBeCloseTo(10)
  expect(calc('lina', ['diffusal_blade'], { replenishingMana: false }).dps).toBeCloseTo(noMana.dps)
  const settings = { level: 18, targetMana: 2000, targetManaPercent: 0, heroState: { antimage_mana_break: 4 } }
  const empty = calc('antimage', [], settings)
  const fiveMana = calc('antimage', [], { ...settings, targetManaPercent: 0.25 })
  expect((fiveMana.physical - empty.physical) / empty.attacksPerSecond).toBeCloseTo(5 * 0.65)
})

test('poison refreshes preserve tick phase and expiry starts a new poison', () => {
  const queue = [], ticks = []
  let time = 0
  const schedule = (at, run) => { if (at < 15) queue.push({ at, run }) }
  const apply = attackPoison(3, schedule, () => ticks.push(time))
  for (const at of [0, 0.4, 0.8, 1.2, 6, 6.2]) schedule(at, () => apply(time))
  while (queue.length) {
    queue.sort((a, b) => a.at - b.at)
    const event = queue.shift(); time = event.at; event.run()
  }
  expect(ticks).toEqual([1, 2, 3, 4, 7, 8, 9])
})

test('both burst engines start Miasma after impact and exclude ticks at the cutoff', () => {
  for (const key of ['lina', 'sven']) {
    const h = hero(key)
    const settings = { ...defaults, level: 1, targetHealth: 4000 }
    const burst = { ...burstDefaults, distance: 0, window: 4, disabled: Object.fromEntries(h.abilities.map(a => [a.key, true])) }
    const result = calculateBurst(h, [item('hydras_breath')], settings, burst)
    const firstAttack = result.events.find(e => e.kind === 'attack').time
    const poison = result.events.filter(e => e.source === 'Miasma')
    expect(poison.length).toBe(3)
    expect(poison.map(e => e.time)).toEqual([firstAttack + 1, firstAttack + 2, firstAttack + 3])
    for (const tick of poison) expect(tick.damage).toBeCloseTo(75)
    const early = calculateBurst(h, [item('hydras_breath')], settings, { ...burst, window: firstAttack + 1 })
    expect(early.events.filter(e => e.source === 'Miasma')).toEqual([])
    const duplicate = calculateBurst(h, [item('hydras_breath'), item('hydras_breath')], settings, burst)
    expect(duplicate.events.filter(e => e.source === 'Miasma').every(e => e.damage === 75)).toBe(true)
  }
})

test('dummy resource overrides survive purchases and hero changes and reset independently of percentages', async ({ page }, testInfo) => {
  await page.goto('/#/tools/dota')
  const hp = page.getByLabel('Maximum HP', { exact: true }), mp = page.getByLabel('Maximum MP', { exact: true })
  await expect(hp).toHaveValue('600'); await expect(mp).toHaveValue('300')
  await hp.fill('5000')
  await page.getByLabel('Level', { exact: true }).fill('18')
  await expect(hp).toHaveValue('5000'); await expect(mp).toHaveValue('1000')
  await mp.fill('2500')
  await page.getByLabel('Current HP (%)', { exact: true }).fill('25')
  await page.getByLabel('Current MP (%)', { exact: true }).fill('40')
  await page.getByLabel('Your hero').selectOption('sven')
  await page.getByLabel('Search items', { exact: true }).fill('Hydra')
  await page.getByRole('button', { name: "Buy Hydra's Breath", exact: true }).click()
  await expect(hp).toHaveValue('5000'); await expect(mp).toHaveValue('2500')
  await expect(page.getByText(/Includes .* Miasma burn DPS/)).toBeVisible()
  await page.getByRole('button', { name: 'Use recommended values' }).click()
  await expect(hp).toHaveValue('2300'); await expect(mp).toHaveValue('1000')
  await expect(page.getByLabel('Current HP (%)', { exact: true })).toHaveValue('25')
  await expect(page.getByLabel('Current MP (%)', { exact: true })).toHaveValue('40')
  await page.getByLabel('Replenishing mana (enables Mana Break)').uncheck()
  await expect(page.getByLabel('Current MP (%)', { exact: true })).toHaveValue('0')
  await page.getByLabel('Current MP (%)', { exact: true }).fill('50')
  await expect(page.getByLabel('Replenishing mana (enables Mana Break)')).toBeChecked()
  await page.getByRole('region', { name: 'Target dummy' }).screenshot({ path: testInfo.outputPath('dummy-resources-desktop.png') })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('region', { name: 'Target dummy' }).screenshot({ path: testInfo.outputPath('dummy-resources-mobile.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
