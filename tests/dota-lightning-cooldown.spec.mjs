import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { cooldownProcRate } from '../src/features/dota/attackItemProcs.ts'
import { calculate, defaults, rankPurchases } from '../src/features/dota/model.ts'
import { burstDefaults, calculateBurst, compareBurstPurchases } from '../src/features/dota/burst.ts'

const snapshot = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const hero = key => snapshot.heroes.find(h => h.key === key)
const item = key => snapshot.items.find(i => i.key === key)
const fast = { ...defaults, level: 30, armor: 0, resistance: 0, consumedMoon: true, heroState: { alchemist_chemical_rage: 3 } }
const equipment = ['mjollnir', 'moon_shard', 'moon_shard', 'moon_shard'].map(item)

test('cooldown suppresses only attacks strictly before expiry, not every attack', () => {
  expect(cooldownProcRate(4, 0.25, 0.2)).toBe(1)
  expect(cooldownProcRate(5, 0.25, 0.2)).toBe(1.25)
  expect(cooldownProcRate(5.001, 0.25, 0.2)).toBeCloseTo(5.001 / 5)
  expect(cooldownProcRate(7, 0.25, 0.2)).toBe(1.4)
  expect(cooldownProcRate(10, 0.25, 0.2)).toBe(2)
  expect(cooldownProcRate(10.001, 0.25, 0.2)).toBeCloseTo(10.001 / 6)
  expect(cooldownProcRate(100, 0.25, 0.2)).toBeCloseTo(100 / 23)
  expect(cooldownProcRate(7, 1, 0.2)).toBe(3.5)
  expect(cooldownProcRate(7, 0.25, 0)).toBe(1.75)
  expect(cooldownProcRate(0, 0.25, 0.2)).toBe(0)
  expect(cooldownProcRate(7, 0, 0.2)).toBe(0)
})

test('independent PRD distribution produces the same long-run rate after a blocked attack', () => {
  // Wiki's 25% PRD constant: enumerate each possible eligible waiting time.
  const constant = 0.08474409185231699
  let surviving = 1, expectedSeconds = 0, probability = 0
  for (let n = 1; n <= 12; n++) {
    const success = surviving * Math.min(1, n * constant)
    expectedSeconds += success * (n + 1) / 7
    probability += success
    surviving -= success
  }
  expect(probability).toBeCloseTo(1, 12)
  expect(cooldownProcRate(7, 0.25, 0.2)).toBeCloseTo(1 / expectedSeconds, 12)
})

test('lightning cooldown ignores Octarine, spares Pierce, and follows snapshot changes', () => {
  const base = calculate(hero('alchemist'), equipment, fast)
  const cdr = calculate(hero('alchemist'), [...equipment, item('octarine_core')], fast)
  expect(cdr.magical).toBeCloseTo(base.magical)
  const pierce = calculate(hero('alchemist'), [...equipment, item('monkey_king_bar'), item('bloodthorn')], fast)
  expect(pierce.magical).toBeCloseTo(1.4 * 180 + 7 * (56 + 24))
  const slower = { ...item('mjollnir'), values: { ...item('mjollnir').values, chain_cooldown: [0.4] } }
  const updated = calculate(hero('alchemist'), [slower, ...equipment.slice(1)], fast)
  expect(updated.warnings).toEqual([])
  expect(updated.magical).toBeCloseTo(7 / 6 * 180)
})

test('fast sustained purchases remain available while affected burst comparisons stay withheld', () => {
  const alchemist = hero('alchemist')
  const burst = { ...burstDefaults, window: 3, disabled: Object.fromEntries(alchemist.abilities.map(a => [a.key, true])) }
  const purchases = rankPurchases(alchemist, equipment, fast, snapshot.items)
  expect(purchases.length).toBeGreaterThan(0)
  expect(calculateBurst(alchemist, equipment, fast, burst).warnings.join(' ')).toMatch(/short-window proc timing/)
  expect(compareBurstPurchases(alchemist, equipment, fast, burst, purchases).every(p => p.burstDelta === null)).toBe(true)
})

test('clustered flurries and extra attacks cannot borrow a regular-cadence lightning estimate', () => {
  for (const [key, state] of [
    ['marci', { marci_unleash: 3, marci_unleash_on: true }],
    ['weaver', { weaver_geminate_attack: 4 }],
  ]) {
    const settings = { ...defaults, level: 18, heroState: state }
    expect(calculate(hero(key), [item('mjollnir')], settings).warnings.join(' ')).toMatch(/clustered or modified attack procs/)
    expect(rankPurchases(hero(key), [item('mjollnir')], settings, snapshot.items)).toEqual([])
    expect(calculate(hero(key), [item('monkey_king_bar')], settings).warnings).toEqual([])
  }
})

test('lightning item details distinguish the hidden proc cooldown from the active cooldown', async ({ page }) => {
  await page.goto('/#/tools/dota')
  for (const name of ['Maelstrom', 'Mjollnir']) {
    await page.getByLabel('Search items', { exact: true }).fill(name)
    await page.getByRole('button', { name: `Details for ${name}`, exact: true }).click()
    const details = page.getByRole('dialog', { name: 'Item details' })
    const timing = details.getByRole('region', { name: 'Chain Lightning timing' })
    await expect(timing).toContainText('Internal proc cooldown0.2s')
    await expect(timing).toContainText('Proc chance on eligible attacks25%')
    await expect(timing).toContainText('Above 5 attacks per second')
    await expect(timing).toContainText('Cooldown reduction does not shorten it')
    await expect(timing).toContainText('does not block Pierce')
    await page.keyboard.press('Escape')
  }
})
