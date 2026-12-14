import { legacySnapshot, legacyDefaults as defaults } from './dota-fixture.mjs'
import { test, expect } from '@playwright/test'
import { automaticAttributePoints, calculate, heroLimitation, rankPurchases } from '../src/features/dota/model.ts'
import { heroEffectSignature } from '../src/features/dota/heroCoverage.ts'
import { heroAutomaticAttributePoints, heroSpentAttributePoints } from '../src/features/dota/attributeSkills.ts'
import { talentLabel } from '../src/features/dota/heroPresentation.ts'
import { heroModels } from '../src/features/dota/heroes/index.ts'
import { abilityCoverage, heroControls } from '../src/features/dota/heroEngine.ts'

const snapshot = legacySnapshot
const hero = key => snapshot.heroes.find(entry => entry.key === key)

test('attribute allocation merges linked skill buttons and handles Invoker bonus orb points', () => {
  for (const key of ['lina', 'windrunner', 'dark_willow', 'jakiro', 'morphling', 'troll_warlord', 'kez']) {
    for (let level = 1; level <= 30; level++) expect(heroAutomaticAttributePoints(hero(key), level), `${key} level ${level}`).toBe(automaticAttributePoints(level))
  }
  expect(heroAutomaticAttributePoints(hero('invoker'), 25)).toBe(4)
  expect(heroAutomaticAttributePoints(hero('invoker'), 26)).toBe(5)
  expect(heroAutomaticAttributePoints(hero('invoker'), 30)).toBe(7)
  expect(heroSpentAttributePoints(hero('invoker'), 20, 4)).toBe(4)
  expect(heroAutomaticAttributePoints(hero('meepo'), 17)).toBe(2)
  expect(heroAutomaticAttributePoints(hero('meepo'), 30)).toBe(7)
})

test('all selected hero effects have valid source fields, complete coverage, and finite output', () => {
  const errors = []
  const items = ['power_treads', 'greater_crit', 'monkey_king_bar', 'ultimate_scepter', 'skadi', 'kaya'].map(key => snapshot.items.find(item => item.key === key))
  for (const h of snapshot.heroes) {
    if (['lina', 'windrunner'].includes(h.key)) continue
    const model = heroModels[h.key]
    expect(Object.keys(abilityCoverage(h, model)).sort(), h.name).toEqual(h.abilities.map(ability => ability.key).sort())
    const heroState = Object.fromEntries(heroControls(h).map(control => [control.key,
      control.type === 'toggle' ? true : control.type === 'rank' ? control.max ?? 30 : control.default ?? 0]))
    const result = calculate(h, items, { ...defaults, level: 30, shard: true, scepterBlessing: true, heroState })
    errors.push(...result.warnings.filter(warning => /missing from the snapshot|differ from the supported version/.test(warning)))
    expect(Number.isFinite(result.dps), h.name).toBe(true)
    expect(result.dps, h.name).toBeGreaterThanOrEqual(0)
  }
  expect(errors).toEqual([])
})

test('balance values can refresh but changed hero mechanics stop purchase rankings', () => {
  const original = hero('drow_ranger')
  const balance = structuredClone(original)
  balance.abilities.find(ability => ability.key === 'drow_ranger_trueshot').values.trueshot_agi_bonus[0] += 5
  expect(heroEffectSignature(balance)).toBe(heroEffectSignature(original))
  expect(heroLimitation(balance)).toBeUndefined()
  const reworked = structuredClone(original)
  reworked.abilities[0].description += ' Changed attack behavior.'
  expect(heroLimitation(reworked)).toContain('differ from the supported version')
  expect(rankPurchases(reworked, [], defaults, snapshot.items)).toEqual([])
})

test('talent labels resolve source placeholders without displaying markup', () => {
  expect(talentLabel(hero('abaddon'), 'special_bonus_unique_abaddon_5')).toBe('+30 Curse of Avernus DPS')
  for (const h of snapshot.heroes) for (const talent of h.talents) {
    expect(talentLabel(h, talent.key)).not.toMatch(/\{s:|<[^>]+>/)
  }
})

test('every hero has an adapter and finite damage through levels and upgrades', () => {
  for (const h of snapshot.heroes) {
    if (!['lina', 'windrunner'].includes(h.key)) expect(heroModels[h.key], h.name).toBeTruthy()
    const controls = heroControls(h)
    expect(new Set(controls.map(control => control.key)).size, `${h.name} controls`).toBe(controls.length)
    for (const level of [1, 6, 12, 18, 25, 30]) {
      for (const upgraded of [false, true]) {
        const result = calculate(h, [], { ...defaults, level, armor: 15, resistance: 25, shard: upgraded, scepterBlessing: upgraded })
        for (const field of ['dps', 'physical', 'magical', 'pure', 'attackDamage', 'attacksPerSecond']) {
          expect(Number.isFinite(result[field]), `${h.name}, level ${level}, ${field}`).toBe(true)
          expect(result[field], `${h.name}, level ${level}, ${field}`).toBeGreaterThanOrEqual(0)
        }
      }
    }
  }
})

test('hero controls survive changes of level and hero without keeping stale state', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  await page.getByLabel('Your hero').selectOption('huskar')
  await page.getByLabel('Level', { exact: true }).fill('25')
  const controls = page.getByRole('region', { name: 'Skills' })
  await expect(controls).not.toContainText('currently cover Lina')
  await expect(controls.getByText('Attack assumptions', { exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Talent tree' })).toBeVisible()
  await expect(controls).not.toContainText('{s:')
  await page.getByLabel('Your hero').selectOption('invoker')
  await expect(page.getByRole('group', { name: 'Attribute skill points' }).locator('[aria-pressed="true"]')).toHaveCount(4)
  await page.getByLabel('Level', { exact: true }).fill('26')
  await expect(page.getByRole('group', { name: 'Attribute skill points' }).locator('[aria-pressed="true"]')).toHaveCount(5)
  await page.getByLabel('Your hero').selectOption('lina')
  await expect(page.getByRole('group', { name: 'Attribute skill points' }).locator('[aria-pressed="true"]')).toHaveCount(7)
})


test('hero ranks and planned upgrade buffs use accessible controls and apply only with the upgrade', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  await page.getByLabel('Your hero').selectOption('drow_ranger')
  await page.getByLabel('Level', { exact: true }).fill('25')
  await page.getByLabel('Frost Arrows', { exact: true }).selectOption('4')
  const dps = page.getByTestId('dota-dps')
  const before = await dps.innerText()
  await expect(page.getByLabel('Glacier: target below Drow', { exact: true })).toBeDisabled()
  await expect(dps).toHaveText(before)
  await page.getByRole('button', { name: 'Aghanim’s Shard consumed' }).click()
  await expect(dps).not.toHaveText(before)
  await page.getByLabel('Your hero').selectOption('invoker')
  await expect(page.getByLabel('Scepter orb', { exact: true })).toBeVisible()
})
