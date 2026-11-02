import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { calculate, defaults, rankPurchases } from '../src/features/dota/model.ts'
import { burstDefaults, calculateBurst, compareBurstPurchases } from '../src/features/dota/burst.ts'

const snapshot = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const marci = snapshot.heroes.find(h => h.key === 'marci')
const item = key => snapshot.items.find(i => i.key === key)
const settings = active => ({ ...defaults, level: 18, armor: 0, resistance: 0,
  heroState: { marci_bodyguard: 4, marci_unleash: 3, marci_unleash_on: active } })

test('Unleash keeps its five-hit cycle and recovery while cooldown-free attack procs remain rankable', () => {
  const plain = calculate(marci, [], settings(true))
  const speed = calculate(marci, [item('moon_shard')], settings(true))
  for (const stats of [plain, speed]) {
    const withinFlurry = stats.attackSpeed / (100 * marci.bat)
    expect(stats.attacksPerSecond).toBeCloseTo(5 / (4 / withinFlurry + 1.5))
    expect(stats.burstWarnings).toContain('Flurry timing needs discrete burst validation.')
  }
  expect(speed.attacksPerSecond).toBeGreaterThan(plain.attacksPerSecond)
  expect(speed.attacksPerSecond).toBeLessThan(5 / 1.5)
  const mkb = calculate(marci, [item('monkey_king_bar')], settings(true))
  expect(mkb.warnings).toEqual([])
  expect(mkb.magical / mkb.attacksPerSecond).toBeCloseTo(150 / 5 + 0.8 * 70)
  expect(rankPurchases(marci, [], settings(true), [item('monkey_king_bar')])).toHaveLength(1)
  const burst = { ...burstDefaults, window: 3, disabled: Object.fromEntries(marci.abilities.map(a => [a.key, true])) }
  expect(calculateBurst(marci, [], settings(true), burst).warnings.join(' ')).toContain('Flurry timing')
  const purchases = rankPurchases(marci, [], settings(true), [item('greater_crit')])
  expect(compareBurstPurchases(marci, [], settings(true), burst, purchases)[0].burstDelta).toBeNull()
})

test('flurry cooldowns withhold equipped and candidate items, including poison', () => {
  for (const key of ['maelstrom', 'mjollnir', 'echo_sabre', 'harpoon', 'basher', 'abyssal_blade', 'witch_blade', 'devastator']) {
    expect(calculate(marci, [item(key)], settings(true)).warnings.length, key).toBeGreaterThan(0)
    expect(rankPurchases(marci, [], settings(true), [item(key)]), key).toEqual([])
    expect(rankPurchases(marci, [item(key)], settings(true), [item('greater_crit')]), key).toEqual([])
  }
  for (const key of ['maelstrom', 'mjollnir', 'witch_blade', 'devastator']) {
    expect(calculate(marci, [item(key)], settings(false)).warnings, key).toEqual([])
    expect(rankPurchases(marci, [], settings(false), [item(key)]), key).toHaveLength(1)
  }
})

test('Parasma poison uses its seven-second item cooldown, including cooldown reduction', () => {
  for (const cdr of [false, true]) {
    const poison = item('devastator')
    const items = [poison, ...(cdr ? [item('octarine_core')] : [])]
    const stats = calculate(marci, items, settings(false))
    const cooldown = 7 * (cdr ? 0.75 : 1)
    const nextReadyAttack = Math.ceil(cooldown * stats.attacksPerSecond - 1e-9) / stats.attacksPerSecond
    expect(stats.magical).toBeCloseTo(stats.attributes[2] * 0.75 * 4 / nextReadyAttack)
    const legacyChanged = { ...poison, values: { ...poison.values, passive_cooldown: [0.1] } }
    expect(calculate(marci, [legacyChanged, ...items.slice(1)], settings(false)).magical).toBeCloseTo(stats.magical)
  }
})

test('item details separate Echo Strike and Bash cooldowns from their upgraded actives', async ({ page }) => {
  await page.goto('/#/tools/dota')
  await page.getByLabel('Your hero').selectOption('marci')
  await page.getByRole('button', { name: 'All items', exact: true }).click()
  for (const name of ['Echo Sabre', 'Harpoon', 'Skull Basher', 'Abyssal Blade']) {
    await page.getByLabel('Search items', { exact: true }).fill(name)
    await page.locator('.dota-shop-inspect').click()
    const details = page.getByRole('dialog', { name: 'Item details' })
    const echo = name === 'Echo Sabre' || name === 'Harpoon'
    const timing = details.getByRole('region', { name: echo ? 'Echo Strike timing' : 'Bash timing' })
    await expect(timing).toContainText(`Base passive cooldown${echo ? '5' : '2.3'}s`)
    if (echo) {
      await expect(timing).toContainText('not an instant bonus hit')
      await expect(timing).toContainText('final-strike and recovery interaction needs timing validation')
    }
    if (name === 'Harpoon') {
      await expect(timing).toContainText('Cooldown reduction and cooldown resets do not affect Echo Strike')
      await expect(details.getByLabel('Ability costs')).toContainText('19s')
    }
    if (name === 'Abyssal Blade') {
      await expect(timing).toContainText('Casting Overwhelm also starts the Bash cooldown')
      await expect(details.getByLabel('Ability costs')).toContainText('35s')
    }
    await page.keyboard.press('Escape')
  }
})
