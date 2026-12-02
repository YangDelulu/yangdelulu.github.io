import { legacySnapshot, legacyDefaults as defaults } from './dota-fixture.mjs'
import { test, expect } from '@playwright/test'
import { calculate, purchaseSettings, rankPurchases } from '../src/features/dota/model.ts'
import { burstDefaults, calculateBurst, compareBurstPurchases } from '../src/features/dota/burst.ts'
import { defaultUpgradeSettings, upgradeBuffs } from '../src/features/dota/upgradeBuffs.ts'

const snapshot = legacySnapshot
const hero = key => snapshot.heroes.find(h => h.key === key)
const item = key => snapshot.items.find(i => i.key === key)
const lina = hero('lina')

test('upgrade shortcuts share hero settings and cannot grant unowned buffs', () => {
  const settings = defaultUpgradeSettings(lina, { ...defaults, level: 18, fierySoul: 4, fieryStacks: 0 })
  expect(settings.linaFlameCloak).toBe(true)
  expect(settings.linaSupercharge).toBe(true)
  expect(calculate(lina, [], settings).dps).toBe(calculate(lina, [], { ...settings, linaFlameCloak: false, linaSupercharge: false }).dps)
  const off = upgradeBuffs(lina, 'ultimate_scepter', settings)[0].update(false)
  expect(off.linaFlameCloak).toBe(false)
  expect(off.linaSupercharge).toBe(true)
  expect(calculate(lina, [item('ultimate_scepter')], settings).dps).toBeGreaterThan(calculate(lina, [item('ultimate_scepter')], off).dps)
  expect(upgradeBuffs(lina, 'aghanims_shard', defaults)[0].locked).toBe(true)
  expect(upgradeBuffs(lina, 'moon_shard', defaults)).toEqual([])
})

test('Shard purchases consume no slot, charge once and use upgrade settings in DPS and burst', () => {
  const inventory = Array.from({ length: 6 }, () => item('branches'))
  const settings = { ...defaults, level: 18, fierySoul: 4, fieryStacks: 0, linaSupercharge: true }
  const purchases = rankPurchases(lina, inventory, settings, snapshot.items)
  const shard = purchases.find(p => p.item.key === 'aghanims_shard')
  expect(shard.upgrade).toBe('shard')
  expect(shard.inventory).toEqual(inventory)
  expect(shard.consumed).toEqual([])
  expect(shard.cost).toBe(item('aghanims_shard').cost)
  expect(shard.delta).toBeGreaterThan(0)
  const upgraded = purchaseSettings(shard, settings)
  expect(upgraded.shard).toBe(true)
  expect(settings.shard).toBe(false)
  expect(rankPurchases(lina, inventory, upgraded, snapshot.items).some(p => p.item.key === 'aghanims_shard')).toBe(false)
  const burst = { ...burstDefaults, window: 3 }
  const compared = compareBurstPurchases(lina, inventory, settings, burst, purchases).find(p => p.upgrade === 'shard')
  expect(compared.burst.total).toBeCloseTo(calculateBurst(lina, inventory, upgraded, burst).total)
  expect(compared.burstDelta).toBeGreaterThan(0)
})

test('generic upgrade toggles derive from hero controls and preserve unrelated selections', () => {
  const zeus = hero('zuus')
  const settings = defaultUpgradeSettings(zeus, { ...defaults, level: 18, targetHealth: 2500 })
  const toggle = upgradeBuffs(zeus, 'aghanims_shard', settings).find(c => c.key === 'lightning_hands')
  expect(toggle.active).toBe(true)
  const off = toggle.update(false)
  expect(off.targetHealth).toBe(2500)
  expect(off.heroState.lightning_hands).toBe(false)
  const onPurchase = rankPurchases(zeus, [], settings, snapshot.items).find(p => p.upgrade === 'shard')
  const offPurchase = rankPurchases(zeus, [], off, snapshot.items).find(p => p.upgrade === 'shard')
  expect(onPurchase.delta).toBeGreaterThan(offPurchase.delta)
})

test('Scepter row toggle previews Flame Cloak without buying and stays synced after purchase', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  await page.getByLabel('Level', { exact: true }).fill('18')
  await page.getByLabel('Fiery Soul level').selectOption('4')
  await page.getByLabel('Fiery Soul stacks', { exact: true }).fill('0')
  await page.getByLabel('Search items').fill('Scepter')
  const row = page.getByRole('row').filter({ has: page.getByRole('button', { name: `Buy ${item('ultimate_scepter').name}`, exact: true }) })
  const toggle = row.getByRole('button', { name: 'Scepter: Flame Cloak' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  const baseline = await page.getByTestId('dota-dps').textContent()
  const enabled = await row.textContent()
  await toggle.click()
  await expect(row).not.toHaveText(enabled)
  await expect(page.getByLabel('Flame Cloak active (requires Scepter)')).not.toBeChecked()
  await expect(page.getByTestId('dota-dps')).toHaveText(baseline)
  await expect(page.getByRole('button', { name: 'Empty inventory slot 1' })).toBeVisible()
  await toggle.click()
  await row.getByRole('button', { name: `Buy ${item('ultimate_scepter').name}`, exact: true }).click()
  const slot = page.getByRole('group', { name: 'Inventory slot 1', exact: true })
  await expect(slot.getByRole('button', { name: 'Scepter: Flame Cloak' })).toHaveAttribute('aria-pressed', 'true')
  await slot.getByRole('button', { name: 'Scepter: Flame Cloak' }).click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
})

test('Shard row purchases a consumed upgrade and its compact buff toggle stays independent', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  await page.getByLabel('Level', { exact: true }).fill('18')
  await page.getByLabel('Fiery Soul level').selectOption('4')
  await page.getByLabel('Search items').fill('aghanim')
  const row = page.getByRole('row').filter({ has: page.getByRole('button', { name: `Buy ${item('aghanims_shard').name}`, exact: true }) })
  await row.getByRole('button', { name: 'Shard: Laguna supercharge' }).click()
  await expect(page.getByRole('button', { name: 'Aghanim’s Shard consumed', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await row.getByRole('button', { name: `Buy ${item('aghanims_shard').name}`, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Aghanim’s Shard consumed', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: /Empty inventory slot/ })).toHaveCount(6)
  await expect(row).toHaveCount(0)
  const upgrades = page.getByRole('group', { name: 'Consumed upgrades' })
  await upgrades.getByRole('button', { name: 'Shard: Laguna supercharge' }).click()
  await expect(page.getByLabel('Laguna supercharge active (requires Shard, level 6)')).toBeChecked()
  await expect(page.getByRole('button', { name: 'Aghanim’s Shard consumed', exact: true })).toHaveAttribute('aria-pressed', 'true')
})
