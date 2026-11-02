import { test, expect } from '@playwright/test'
import snapshot from '../src/data/dota.json' with { type: 'json' }
import { availableHeroes, rebaseInventory, resolveHeroData } from '../src/features/dota/calculationData.ts'
import { calculate, defaults, rankPurchases } from '../src/features/dota/model.ts'
import { burstDefaults, calculateBurst } from '../src/features/dota/burst.ts'

const issue = { id: 'rework', scope: 'hero', key: 'lina', status: 'needs-review', reason: 'Lina skills reworked' }
function patched() {
  const data = structuredClone(snapshot)
  data.patch = 'next-patch'
  data.heroes.find(h => h.key === 'lina').abilities.pop()
  data.items.find(i => i.key === 'moon_shard').values.consumed_bonus[0] = 999
  data.maintenance = { issues: [issue] }
  data.compatibility = { heroPatches: { lina: snapshot.patch }, heroVersions: { lina: 'previous' }, versions: { previous: structuredClone(snapshot) } }
  return data
}

test('outdated heroes calculate with the whole compatible snapshot, including consumed upgrades', () => {
  const data = patched()
  const selected = resolveHeroData(data, 'lina')
  expect(selected.outdated).toBe(true)
  expect(selected.legacy).toBe(true)
  expect(selected.patch).toBe(snapshot.patch)
  const settings = { ...defaults, level: 18, consumedMoon: true, calculationContext: selected.context }
  const oldHero = snapshot.heroes.find(h => h.key === 'lina')
  expect(calculate(selected.hero, [], settings).dps).toBe(calculate(oldHero, [], { ...defaults, level: 18, consumedMoon: true }).dps)
  expect(calculateBurst(selected.hero, [], settings, { ...burstDefaults, window: 3 }).warnings).toEqual([])
  expect(rankPurchases(selected.hero, [], settings, selected.items).length).toBeGreaterThan(0)
  expect(resolveHeroData(data, 'axe').outdated).toBe(false)
})

test('acknowledged pending data stays legacy until promotion; unknown heroes remain unranked', () => {
  const data = patched()
  data.maintenance.issues[0].status = 'accepted'
  expect(resolveHeroData(data, 'lina').legacy).toBe(true)
  const h = { ...structuredClone(data.heroes[0]), key: 'new_hero', id: 9999 }
  data.heroes.push(h)
  const selected = resolveHeroData(data, 'new_hero')
  expect(selected.outdated).toBe(true)
  expect(selected.legacy).toBe(false)
  expect(selected.supportedPatch).toBeNull()
  expect(rankPurchases(h, [], { ...defaults, calculationContext: selected.context }, selected.items)).toEqual([])
})

test('removed heroes remain selectable and inventory values rebind across calculation patches', () => {
  const data = patched()
  data.heroes = data.heroes.filter(h => h.key !== 'lina')
  expect(availableHeroes(data).some(h => h.key === 'lina')).toBe(true)
  const selected = resolveHeroData(data, 'lina')
  expect(selected.legacy).toBe(true)
  const oldItem = selected.items.find(i => i.key === 'moon_shard')
  const rebound = rebaseInventory([{ ...data.items.find(i => i.key === 'moon_shard'), state: { active: false } }, { key: 'removed_item' }], selected.items)
  expect(rebound).toEqual([{ ...oldItem, state: { active: false } }])
})

test('legacy data with an incompatible formula is not presented as verified', () => {
  const data = patched()
  data.compatibility.versions.previous.heroes.find(h => h.key === 'lina').abilities[0].description += ' changed'
  expect(resolveHeroData(data, 'lina').legacy).toBe(false)
})

test('skills use source order and active duration is visible beside the selected DPS window', async ({ page }) => {
  await page.goto('/#/tools/dota')
  await page.getByLabel('Level', { exact: true }).fill('18')
  const casts = page.locator('.dota-burst-spells input[type=checkbox]')
  await expect(casts.nth(0)).toHaveAttribute('aria-label', 'Cast Dragon Slave')
  await expect(casts.nth(1)).toHaveAttribute('aria-label', 'Cast Light Strike Array')
  await expect(casts.nth(2)).toHaveAttribute('aria-label', 'Cast Laguna Blade')
  await expect(page.getByTestId('dota-hero-status')).toContainText(`Updated for patch ${snapshot.patch}`)
  await expect(page.getByTestId('dota-dps-window')).toContainText('continuous')
  await page.getByRole('button', { name: 'All items', exact: true }).click()
  await page.getByLabel('Search items', { exact: true }).fill('Mask of Madness')
  await expect(page.getByRole('button', { name: 'Mask of Madness: Berserk', exact: true })).toContainText('6s | 38% uptime')
  await page.getByRole('button', { name: 'Equip Mask of Madness', exact: true }).click()
  await expect(page.getByTestId('dota-dps-window')).toContainText('6s')
  await expect(page.getByTestId('dota-dps-window')).toContainText('Berserk')
})
