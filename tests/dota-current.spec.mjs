import { expect, test } from '@playwright/test'
import source from '../src/data/dota.json' with { type: 'json' }
import { availableHeroes, resolveHeroData } from '../src/features/dota/calculationData.ts'
import { calculate, defaults } from '../src/features/dota/model.ts'
import { burstDefaults, calculateBurst } from '../src/features/dota/burst.ts'
import { abilityCoverage } from '../src/features/dota/heroEngine.ts'

// Keep testing the active catalog when a patch-specific numerical suite no longer applies.
test('every released hero resolves to the intended calculation and compatible catalog', () => {
  expect(source.maintenance.issues.filter(issue => issue.status === 'needs-review')).toEqual([])
  const heroes = availableHeroes(source)
  expect(heroes.length).toBeGreaterThan(Object.keys(source.compatibility.heroVersions).length)
  for (const { key } of heroes) {
    const mode = resolveHeroData(source, key)
    const legacy = Object.hasOwn(source.compatibility.heroVersions, key)
    expect(mode.legacy, key).toBe(legacy)
    expect(mode.outdated, key).toBe(legacy)
    expect(mode.patch, key).toBe(legacy ? source.compatibility.heroPatches[key] : source.patch)
    const settings = { ...defaults, level: 18, calculationContext: mode.context }
    const stats = calculate(mode.hero, [], settings)
    expect(Number.isFinite(stats.dps), key).toBe(true)
    expect(Number.isFinite(calculateBurst(mode.hero, [], settings, burstDefaults).total), key).toBe(true)
  }
})

const mode = resolveHeroData(source, 'bex')
const settings = { ...defaults, level: 20, resistance: 25, calculationContext: mode.context }
const combo = (spells, window, other = {}, options = {}) => calculateBurst(mode.hero, [], { ...settings, ...other }, {
  ...burstDefaults, window, distance: 0,
  disabled: Object.fromEntries(mode.hero.abilities.map(a => [a.key, !spells.includes(a.key)])), ...options,
})

test('Bex uses actual projectile, latch, channel and held Madness values', () => {
  expect(mode.legacy).toBe(false)
  expect(Object.keys(abilityCoverage(mode.hero)).sort()).toEqual(mode.hero.abilities.map(a => a.key).sort())
  expect(combo(['bex_cosmic_horrors'], 1.05).spells).toBe(0)
  const glob = combo(['bex_cosmic_horrors'], 1.06)
  expect(glob.warnings).toEqual([])
  expect(glob.spells).toBeCloseTo(125 * 0.75)
  const heroState = { madness: 50, special_bonus_unique_bex_madness_magic_resist_debuff_per_stack: true }
  expect(combo(['bex_cosmic_horrors'], 1.06, { heroState, level: 19 }).spells).toBe(glob.spells)
  expect(combo(['bex_cosmic_horrors'], 1.06, { heroState }).spells).toBeCloseTo(glob.spells * 1.1)
  const grasp = combo(['bex_eldritch_grasp'], 3.01)
  expect(grasp.events.filter(e => e.kind === 'burn').map(e => e.time)).toEqual([0.25, 0.75, 1.25, 1.75, 2.25, 2.75])
  expect(grasp.spells).toBeCloseTo((25 * 3 + 150) * 0.75)
  const shriek = combo(['bex_shriek'], 4.31)
  expect(shriek.spells).toBeCloseTo(40 * 20 * 0.75)
  expect(shriek.attackCount).toBe(0)
  expect(combo(['bex_shriek'], 0.49, {}, { distance: 300 }).spells).toBe(0)
})

test('Howling Mass allows casting during disarm and resumes attacks after expiry', () => {
  const spells = ['bex_howling_mass', 'bex_cosmic_horrors']
  const result = combo(spells, 4, {}, { order: spells })
  expect(result.warnings).toEqual([])
  expect(result.attackCount).toBe(0)
  expect(result.spells).toBeCloseTo((11 * 180 * 0.25 + 125) * 0.75)
  expect(combo(['bex_howling_mass'], 16).attackCount).toBeGreaterThan(0)
  expect(combo(['bex_tendril'], 4).warnings).toEqual([])
  expect(combo(['bex_tendril'], 4, { scepterBlessing: true }).warnings.join(' ')).toContain('Summon attacks')
  expect(combo(['bex_engorge'], 4).warnings.join(' ')).toContain('Swallowing')
})

test('public calculator exposes the calculation version and excludes maintenance notes', async ({ page }) => {
  await page.goto('/#/tools/dota')
  await page.getByLabel('Your hero').selectOption('bex')
  await expect(page.getByTestId('dota-hero-status')).toContainText(source.patch)
  await expect(page.getByLabel('Cast Cosmic Horrors', { exact: true })).toBeChecked()
  await expect(page.getByTestId('dota-burst')).not.toHaveText('—')
  await page.getByRole('button', { name: 'All items', exact: true }).click()
  await page.getByRole('searchbox').fill('Starforge')
  await page.getByRole('button', { name: 'Equip Starforge', exact: true }).click()
  await expect(page.getByText(/Starforge’s Meteor Hammer and Celestial Flare/).first()).toBeVisible()
  await expect(page.locator('body')).not.toContainText(/awaiting review|Patch review required|need a shared event timeline|latest data check/i)
})
