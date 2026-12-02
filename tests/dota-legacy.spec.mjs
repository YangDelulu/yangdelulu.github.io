import { legacySnapshot as snapshot, legacyDefaults as defaults } from './dota-fixture.mjs'
import { test, expect } from '@playwright/test'
import { availableHeroes, rebaseInventory, resolveHeroData } from '../src/features/dota/calculationData.ts'
import { calculate, rankPurchases } from '../src/features/dota/model.ts'
import { burstDefaults, calculateBurst } from '../src/features/dota/burst.ts'
import { createHeroContext } from '../src/features/dota/heroEngine.ts'
import { attackItemProcs, onHitValue } from '../src/features/dota/attackItemProcs.ts'
import { reviewedFingerprint } from '../src/features/dota/reviewedFingerprint.ts'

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
  await page.goto('/#/tools/dota?patch=7.41f')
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

test('archived strength scaling and approved fingerprints survive later combat rules', () => {
  const hero = { ...snapshot.heroes.find(h => h.key === 'axe'), baseHealth: undefined }
  const older = { ...defaults, calculationContext: { patch: '7.41f', items: [], maintenance: { issues: [] } } }
  const newer = { ...older, calculationContext: { ...older.calculationContext, patch: '7.42a' } }
  expect(createHeroContext(hero, [], older, [30, 0, 0]).maxHealth).toBe(780)
  expect(createHeroContext(hero, [], newer, [30, 0, 0]).maxHealth).toBe(800)
  expect(createHeroContext({ ...hero, baseHealth: 250 }, [], newer, [30, 0, 0]).maxHealth).toBe(850)

  const baseline = { axe: 'legacy', lina: 'unchanged' }
  const overrides = { '7.42': { axe: 'current' }, '7.42a': { axe: 'hotfix' } }
  expect(reviewedFingerprint(baseline, overrides, 'axe', '7.41f')).toBe('legacy')
  expect(reviewedFingerprint(baseline, overrides, 'axe', '7.42')).toBe('current')
  expect(reviewedFingerprint(baseline, overrides, 'axe', '7.42a')).toBe('hotfix')
  expect(reviewedFingerprint(baseline, overrides, 'lina', '7.42a')).toBe('unchanged')
})

test('Focus Fire scales only the reviewed on-hit fields in the newer patch', () => {
  const { heroes, items } = snapshot
  const hero = heroes.find(h => h.key === 'windrunner')
  const item = key => items.find(i => i.key === key)
  const legacy = { ...defaults, level: 18, focusFire: 1, resistance: 0, targetMana: 35, calculationContext: { patch: '7.41f', items, maintenance: { issues: [] } } }
  const current = { ...legacy, calculationContext: { ...legacy.calculationContext, patch: '7.42a' } }
  const desolator = { ...item('desolator'), values: { ...item('desolator').values, corruption_armor: [-6] } }
  expect(calculate(hero, [desolator], legacy).effectiveArmor).toBe(-6)
  expect(calculate(hero, [desolator], current).effectiveArmor).toBe(-4.5)
  expect(calculate(hero, [desolator], { ...current, focusFire: 0 }).effectiveArmor).toBe(-6)
  const heroWithoutFocusFire = { ...hero, abilities: hero.abilities.filter(a => a.key !== 'windrunner_focusfire') }
  expect(calculate(heroWithoutFocusFire, [desolator], current).effectiveArmor).toBe(-6)
  expect(onHitValue(desolator, 'corruption_armor', 1.2)).toBeCloseTo(-7.2)
  expect(onHitValue(desolator, 'bonus_damage', 0.6)).toBe(desolator.values.bonus_damage[0])

  const mkb = item('monkey_king_bar')
  expect(attackItemProcs([mkb], 1)).toEqual(attackItemProcs([mkb]))
  expect(attackItemProcs([mkb], 10).pierceDamage).toBe(mkb.values.bonus_chance_damage[0])
  const oldMkb = calculate(hero, [mkb], legacy)
  const newMkb = calculate(hero, [mkb], current)
  expect(newMkb.magical / oldMkb.magical).toBeCloseTo(0.75)
  const oldDiffusal = calculate(hero, [item('diffusal_blade')], legacy)
  const newDiffusal = calculate(hero, [item('diffusal_blade')], current)
  expect((oldDiffusal.physical - newDiffusal.physical) / newDiffusal.attacksPerSecond).toBeCloseTo(5)
})
