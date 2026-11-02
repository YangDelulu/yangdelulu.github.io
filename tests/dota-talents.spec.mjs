import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { calculate, defaults } from '../src/features/dota/model.ts'
import { burstDefaults, calculateBurst, linaRanks } from '../src/features/dota/burst.ts'
import { normalizeTalentChoices, selectTalent, talentSelected } from '../src/features/dota/talentSelection.ts'

const snapshot = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const hero = key => snapshot.heroes.find(h => h.key === key)
const lina = hero('lina')

test('Lina tree switches between attack and spell talents without leaving a double selection', () => {
  const settings = { ...defaults, level: 18 }
  const base = calculate(lina, [], settings)
  const attack = selectTalent(lina, settings, burstDefaults, 'special_bonus_attack_damage_25', true)
  expect(calculate(lina, [], attack.settings).attackDamage - base.attackDamage).toBe(25)
  const spell = selectTalent(lina, attack.settings, attack.burst, 'special_bonus_unique_lina_1', true)
  expect(spell.settings.linaDamageTalent).toBe(false)
  expect(spell.burst.dragonCooldownTalent).toBe(true)
  expect(calculate(lina, [], spell.settings).dps).toBe(base.dps)
  expect(calculateBurst(lina, [], spell.settings, spell.burst).warnings).toEqual([])
  const cleared = selectTalent(lina, spell.settings, spell.burst, 'special_bonus_unique_lina_1', false)
  expect(cleared.burst.dragonCooldownTalent).toBe(false)
})

test('both sides unlock at 27–30 and lowering the level removes conflicting choices', () => {
  for (const [tier, unlock] of [[10, 27], [15, 28], [20, 29], [25, 30]]) {
    const pair = lina.talents.slice((tier - 10) / 5 * 2, (tier - 10) / 5 * 2 + 2)
    for (const level of [unlock - 1, unlock]) {
      let next = { settings: { ...defaults, level }, burst: burstDefaults }
      for (const talent of pair) next = selectTalent(lina, next.settings, next.burst, talent.key, true)
      expect(pair.filter(t => talentSelected(lina, next.settings, next.burst, t.key))).toHaveLength(level === unlock ? 2 : 1)
      next = normalizeTalentChoices(lina, { ...next.settings, level: tier }, next.burst)
      expect(pair.filter(t => talentSelected(lina, next.settings, next.burst, t.key))).toHaveLength(1)
    }
  }
})

test('talent choices use separate points while a spell talent replaces a utility talent', () => {
  let next = selectTalent(lina, { ...defaults, level: 15, fierySoul: 4, linaDamageTalent: true }, burstDefaults, 'special_bonus_unique_lina_4', true)
  const before = linaRanks(lina, { ...defaults, level: 15, fierySoul: 4, linaDamageTalent: true }, burstDefaults).ranks
  const after = linaRanks(lina, next.settings, next.burst).ranks
  expect(Object.values(after).reduce((a, b) => a + b)).toBe(Object.values(before).reduce((a, b) => a + b))
  next = selectTalent(lina, next.settings, next.burst, 'special_bonus_unique_lina_3', true)
  expect(next.settings.heroState.special_bonus_unique_lina_4).toBe(false)
  expect(next.burst.lsaTalent).toBe(true)
})

test('the tree updates generic hero talents and Windranger’s existing Focus Fire setting', () => {
  const wind = hero('windrunner')
  const windSettings = { ...defaults, level: 20, focusFire: 3 }
  const chosen = selectTalent(wind, windSettings, burstDefaults, 'special_bonus_unique_windranger_8', true)
  expect(chosen.settings.focusTalent).toBe(true)
  expect(calculate(wind, [], chosen.settings).dps).toBeGreaterThan(calculate(wind, [], windSettings).dps)
  const drow = hero('drow_ranger')
  const settings = { ...defaults, level: 25, heroState: { drow_ranger_marksmanship: 3 } }
  const talent = selectTalent(drow, settings, burstDefaults, 'special_bonus_unique_drow_ranger_3', true)
  expect(talent.settings.heroState.special_bonus_unique_drow_ranger_3).toBe(true)
  expect(calculate(drow, [], talent.settings).dps).toBeGreaterThan(calculate(drow, [], settings).dps)
})

for (const width of [320, 1280]) {
  test(`talent tree is above attributes, has two sides and controls damage at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto('/#/tools/dota')
    const tree = page.getByRole('region', { name: 'Talent tree' })
    await expect(tree.getByRole('button')).toHaveCount(8)
    await expect(tree.getByRole('button', { name: 'Level 10: +25 Damage', exact: true })).toBeDisabled()
    await page.getByLabel('Level', { exact: true }).fill('18')
    const attack = tree.getByRole('button', { name: 'Level 10: +25 Damage', exact: true })
    const spell = tree.getByRole('button', { name: /Level 10:.*Dragon Slave Cooldown/ })
    const before = await page.getByTestId('dota-dps').textContent()
    await attack.click()
    await expect(attack).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByTestId('dota-dps')).not.toHaveText(before)
    await spell.click()
    await expect(attack).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByTestId('dota-dps')).toHaveText(before)
    await expect(tree.getByRole('button', { name: /Fiery Soul Magic Resist/ })).toHaveClass(/dota-talent--muted/)
    await expect(page.getByRole('region', { name: 'Skills' })).not.toContainText('Level 10:')
    const treeBox = await tree.boundingBox()
    const orbs = await page.getByRole('group', { name: 'Attribute skill points' }).boundingBox()
    expect(treeBox.y + treeBox.height).toBeLessThan(orbs.y)
    const left = await spell.boundingBox()
    const right = await attack.boundingBox()
    expect(left.x + left.width).toBeLessThan(right.x)
    expect(left.y).toBe(right.y)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByLabel('Your hero').selectOption('windrunner')
    await expect(tree.getByRole('button')).toHaveCount(8)
    await expect(tree.getByRole('button', { name: /Focus Fire Damage Reduction/ })).toBeDisabled()
    await page.getByLabel('Your hero').selectOption('lina')
    await expect(attack).toHaveAttribute('aria-pressed', 'false')
  })
}
