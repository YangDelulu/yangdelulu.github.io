import { expect, test } from '@playwright/test'
import source from '../src/data/dota.json' with { type: 'json' }
import { archivedPatch, resolveHeroData } from '../src/features/dota/calculationData.ts'
import { calculate, defaults, itemBuffName, itemNote, purchasePlan, rankPurchases } from '../src/features/dota/model.ts'
import { burstDefaults, calculateBurst } from '../src/features/dota/burst.ts'

const item = key => source.items.find(item => item.key === key)
const released = Object.keys(source.compatibility.manualReviews)
  .filter(key => source.compatibility.manualReviews[key].patch === source.patch)
const settings = (key, other = {}) => ({ ...defaults, calculationContext: resolveHeroData(source, key).context, ...other })
const hero = key => resolveHeroData(source, key).hero

test.beforeEach(() => {
  test.skip(source.patch !== '7.42a', 'These regression values are specific to patch 7.42a.')
})

test('7.42a publishes a current catalogue and coherent fallback for unreviewed heroes', () => {
  for (const key of ['bloodslinger', 'caduceus', 'ristuls_devotion', 'berserkers_sabatons', 'skypiercer', 'starforge']) {
    expect(item(key), key).toBeDefined()
  }
  for (const key of ['javelin', 'angels_demise', 'helm_of_the_overlord', 'revenants_brooch']) {
    expect(item(key), key).toBeUndefined()
  }
  expect(purchasePlan(item('bloodslinger'), [item('mantle'), item('mantle'), item('blood_grenade')], source.items).cost).toBe(595)
  const old = resolveHeroData(source, 'weaver')
  expect(old.legacy).toBe(true)
  expect(old.patch).toBe('7.41f')
  expect(old.items.some(item => item.key === 'javelin')).toBe(true)
  expect(old.items.some(item => item.key === 'starforge')).toBe(false)
  expect(archivedPatch(source, '7.41f').patch).toBe('7.41f')
  expect(itemBuffName(item('solar_crest'))).toBe('Self-cast Shine')
  expect(itemBuffName(old.items.find(item => item.key === 'solar_crest'))).toBeUndefined()
  expect(itemNote(item('bloodthorn'))).not.toContain('Pierce')
})

test('reviewed current heroes produce finite single-target comparisons and exclude flagged items', () => {
  for (const key of released) {
    const mode = resolveHeroData(source, key)
    expect(mode.legacy, key).toBe(false)
    const numericRefresh = { ...source, patch: '7.42b' }
    expect(resolveHeroData(numericRefresh, key).outdated, key).toBe(false)
    for (const level of [1, 12, 18, 30]) {
      const result = calculate(mode.hero, [], settings(key, { level }))
      expect(result.warnings, key + ' level ' + level).toEqual([])
      expect(Number.isFinite(result.dps), key).toBe(true)
    }
  }
  const ranked = rankPurchases(hero('lina'), [], settings('lina'), source.items)
  expect(ranked.some(entry => entry.item.key === 'berserkers_sabatons')).toBe(true)
  expect(ranked.some(entry => entry.item.key === 'starforge')).toBe(false)
  expect(calculate(hero('lina'), [item('starforge')], settings('lina')).warnings.join(' ')).toContain('Celestial Flare')
})

test('7.42a item potency and Lina talent use the published rules', () => {
  const riki = hero('riki')
  for (const [level, reduction] of [[1, -6.6], [15, -7.2], [30, -7.8]]) {
    expect(calculate(riki, [item('desolator')], settings('riki', { level, heroState: { behind: true } })).effectiveArmor).toBeCloseTo(reduction)
  }
  expect(calculate(riki, [item('desolator')], settings('riki', { heroState: { behind: false } })).effectiveArmor).toBe(-6)
  expect(calculate(riki, [], settings('riki', { level: 18, heroState: { riki_tricks_of_the_trade: 4, riki_tricks_of_the_trade_active: true } })).warnings.join(' ')).toContain('Tricks of the Trade attack timing')
  const lina = hero('lina')
  for (const [level, damage] of [[10, 0], [15, 30]]) {
    const attack = enabled => calculate(lina, [], settings('lina', { level, linaDamageTalent: enabled })).attackDamage
    expect(attack(true) - attack(false)).toBe(damage)
  }
  const arm = enabled => calculate(lina, [item('berserkers_sabatons')], settings('lina', { level: 18, itemStates: { berserkers_sabatons: { active: enabled } } }))
  expect(arm(true).attackDamage - arm(false).attackDamage).toBe(40)
  expect(arm(true).attributes[0] - arm(false).attributes[0]).toBe(30)
  const solar = enabled => calculate(lina, [item('solar_crest')], settings('lina', { itemStates: { solar_crest: { active: enabled } } })).attackSpeed
  expect(solar(true) - solar(false)).toBe(30)
  for (const key of ['bloodslinger', 'caduceus', 'starforge']) {
    expect(calculateBurst(lina, [item(key)], settings('lina'), burstDefaults).warnings.some(message => message.includes(item(key).name))).toBe(true)
  }
})

test('current and historical shop modes stay distinct in the browser', async ({ page }) => {
  await page.goto('/#/tools/dota')
  await expect(page.getByTestId('dota-hero-status')).toHaveText('Updated for patch 7.42a')
  await page.getByRole('button', { name: 'All items', exact: true }).click()
  await page.getByRole('searchbox').fill('Starforge')
  await expect(page.getByRole('button', { name: /Starforge.*Effect not modeled/ })).toBeVisible()
  await page.getByLabel('Patch version').selectOption('7.41f')
  await expect(page.getByTestId('dota-hero-status')).toHaveText('Updated for patch 7.41f')
  await page.getByRole('button', { name: 'All items', exact: true }).click()
  await page.getByRole('searchbox').fill('Javelin')
  await expect(page.getByRole('button', { name: 'Equip Javelin', exact: true })).toBeVisible()
})
