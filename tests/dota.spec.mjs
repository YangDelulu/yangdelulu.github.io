import { legacySnapshot, legacyDefaults as defaults } from './dota-fixture.mjs'
import { test, expect } from '@playwright/test'
import { armorMultiplier, automaticAttributePoints, spentAttributePoints, calculate, equipItem, expectedCrit, itemLimitation, purchasePlan, rankPurchases, value } from '../src/features/dota/model.ts'

import { itemStats, itemAbilities } from '../src/features/dota/itemPresentation.ts'
import { recommendedTarget } from '../src/features/dota/target.ts'

const snapshot = legacySnapshot
const hero = key => snapshot.heroes.find(h => h.key === key)
const item = key => snapshot.items.find(i => i.key === key)
const calc = (name = 'lina', keys = [], settings = {}) => calculate(hero(name), keys.map(item), { ...defaults, ...settings })

test('snapshot contains usable, unique hero and shop records with current buff fields', () => {
  expect(snapshot.heroes.length).toBeGreaterThan(120)
  expect(snapshot.items.length).toBeGreaterThan(170)
  expect(new Set(snapshot.heroes.map(h => h.id)).size).toBe(snapshot.heroes.length)
  expect(new Set(snapshot.items.map(i => i.id)).size).toBe(snapshot.items.length)
  for (const h of snapshot.heroes) {
    expect(h.bat).toBeGreaterThan(0)
    expect(h.baseAttackSpeed).toBeGreaterThan(0)
    expect(h.baseDamageMax).toBeGreaterThanOrEqual(h.baseDamageMin)
    expect(calc(h.key).dps).toBeGreaterThan(0)
  }
  for (const i of snapshot.items) {
    expect(i.cost).toBeGreaterThan(0)
    expect(i.name).toBeTruthy()
    expect(i.key).not.toMatch(/^recipe_/)
    expect(i.recipes.flat().some(key => key.includes('*'))).toBe(false)
  }
  expect(hero('lina').abilities.find(a => a.key === 'lina_laguna_blade').shardValues.supercharge_stacks).toEqual([12])
})

test('level-one Lina and universal Windranger include attribute damage exactly once', () => {
  expect(calc().attackDamage).toBe(53)
  expect(calc().dps).toBeCloseTo(53 * 1.21 / 1.6)
  expect(calc('windrunner').attackDamage).toBeCloseTo(30 + (18 + 20 + 18) * 0.45)
  expect(calc('windrunner').attacksPerSecond).toBeCloseTo(1.1 / 1.5)
  expect(calc('windrunner', [], { level: 18 }).attackDamage).toBeCloseTo(30 + (56 + 17 * 7.9 + 18) * 0.45)
})

test('primary stats, all stats, agility speed and skill points affect DPS independently', () => {
  const base = calc()
  expect(calc('lina', ['mystic_staff']).attackDamage - base.attackDamage).toBe(25)
  expect(calc('lina', ['blade_of_alacrity']).attackDamage).toBe(base.attackDamage)
  expect(calc('lina', ['blade_of_alacrity']).attackSpeed - base.attackSpeed).toBe(10)
  expect(calc('windrunner', ['branches']).attackDamage - calc('windrunner').attackDamage).toBeCloseTo(1.35)
  expect(calc('lina', [], { level: 2, attributePoints: 1 }).attributes).toEqual([24.4, 25.4, 34])
})

test('Lina Fiery Soul respects ability levels and adds talent bonuses per stack', () => {
  expect(calc('lina', [], { fierySoul: 4 }).attackSpeed).toBe(121 + 7 * 7)
  const base = calc('lina', [], { level: 20 })
  const buffed = calc('lina', [], { level: 20, fierySoul: 4, linaSpeedTalent: true })
  expect(buffed.attackSpeed - base.attackSpeed).toBeCloseTo(7 * (28 + 10))
  expect(calc('lina', [], { level: 9, linaDamageTalent: true }).attackDamage).toBe(calc('lina', [], { level: 9 }).attackDamage)
  expect(calc('lina', [], { level: 10, linaDamageTalent: true }).attackDamage - calc('lina', [], { level: 10 }).attackDamage).toBe(25)
})

test('Shard supercharge requires Shard and uses 12 stacks from the snapshot', () => {
  const settings = { level: 18, fierySoul: 4, linaSupercharge: true }
  const base = calc('lina', [], settings)
  const shard = calc('lina', [], { ...settings, shard: true })
  expect(shard.attackSpeed - base.attackSpeed).toBeCloseTo(5 * 28)
  expect(calc('lina', [], { ...settings, level: 1, shard: true }).attackSpeed).toBe(170)
})

test('Focus Fire reduces physical attack damage but never MKB proc damage', () => {
  const base = calc('windrunner', ['monkey_king_bar'], { level: 18 })
  const buffed = calc('windrunner', ['monkey_king_bar'], { level: 18, focusFire: 3 })
  expect(buffed.uncappedAttackSpeed).toBeCloseTo(90 + 20 + 17 * 2.1 + 6 + 50 + 500)
  expect(buffed.attackSpeed).toBe(700)
  expect(buffed.physical / buffed.attacksPerSecond).toBeCloseTo(base.physical / base.attacksPerSecond * 0.75)
  expect(buffed.magical / buffed.attacksPerSecond).toBeCloseTo(0.8 * 70 * 0.75)
  expect(calc('windrunner', [], { level: 5, focusFire: 3 }).dps).toBe(calc('windrunner', [], { level: 5 }).dps)
})

test('crit expectations handle overlap, mixed multipliers, and guaranteed Lina crits', () => {
  expect(expectedCrit([{ chance: 0.3, multiplier: 2.25 }])).toBeCloseTo(1.375)
  expect(expectedCrit([{ chance: 0.3, multiplier: 2.25 }, { chance: 0.3, multiplier: 2.25 }])).toBeCloseTo(1 + 0.51 * 1.25)
  expect(expectedCrit([{ chance: 0.3, multiplier: 2.25 }, { chance: 1, multiplier: 1.5 }])).toBeCloseTo(0.3 * 2.25 + 0.7 * 1.5)
  expect(calc('lina', ['greater_crit'], { level: 25, linaCritTalent: true }).critMultiplier).toBeCloseTo(1.725)
})

test('Butterfly amplifies base plus agility speed, not flat bonus speed, and cap applies last', () => {
  const result = calc('lina', ['butterfly', 'hyperstone'])
  expect(result.attackSpeed).toBeCloseTo((100 + 21 + 30) * 1.2 + 60)
  const capped = calc('lina', Array(6).fill('moon_shard'))
  expect(capped.attackSpeed).toBe(700)
  expect(capped.attacksPerSecond).toBeCloseTo(7 / 1.6)
})

test('armor debuffs, negative armor, MR and magical proc amplification stay separate', () => {
  expect(armorMultiplier(10)).toBeCloseTo(0.625)
  expect(armorMultiplier(-10)).toBeCloseTo(1.375)
  expect(calc('lina', ['desolator', 'blight_stone', 'assault'], { armor: 20 }).effectiveArmor).toBe(9)
  const plain = calc('lina', ['monkey_king_bar'])
  const kaya = calc('lina', ['monkey_king_bar', 'kaya'])
  expect(kaya.magical / plain.magical).toBeCloseTo(1.1)
  expect(calc('lina', ['monkey_king_bar'], { resistance: 100 }).magical).toBe(0)
})

test('Pike active speed is excluded, Treads can switch stats, Dagon levels index correctly', () => {
  expect(calc('lina', ['hurricane_pike']).attackSpeed).toBe(141)
  expect(calc('lina', ['power_treads'], { itemStates: { power_treads: { treads: 2 } } }).attackDamage).toBe(63)
  expect(calc('lina', ['power_treads'], { itemStates: { power_treads: { treads: 1 } } }).attackSpeed).toBe(156)
  expect(value(item('dagon_5'), 'bonus_all_stats')).toBe(10)
  expect(value(item('dagon'), 'bonus_all_stats')).toBe(6)
})

test('item buffs and mana burn apply only under their selected assumptions', () => {
  expect(calc('lina', ['armlet'], { itemStates: { armlet: { active: true } } }).attackDamage - calc('lina', ['armlet'], { itemStates: { armlet: { active: false } } }).attackDamage).toBe(35)
  expect(calc('lina', ['mask_of_madness'], { itemStates: { mask_of_madness: { active: true } } }).attackSpeed).toBe(221)
  const empty = calc('windrunner', ['diffusal_blade'], { replenishingMana: false })
  const mana = calc('windrunner', ['diffusal_blade'], { replenishingMana: true })
  expect((mana.physical - empty.physical) / mana.attacksPerSecond).toBeCloseTo(40)
  const both = calc('windrunner', ['diffusal_blade', 'disperser'], { replenishingMana: true })
  expect((both.physical - calc('windrunner', ['diffusal_blade', 'disperser'], { replenishingMana: false }).physical) / both.attacksPerSecond).toBeCloseTo(40)
})

test('upgrades consume owned components exactly once and charge only the difference', () => {
  const plan = purchasePlan(item('greater_crit'), [item('lesser_crit'), item('demon_edge')], snapshot.items)
  expect(plan.cost).toBe(1000)
  expect(plan.inventory.map(i => i.key)).toEqual(['greater_crit'])
  const nested = purchasePlan(item('mjollnir'), [item('javelin'), item('hyperstone'), item('gloves')], snapshot.items)
  expect(nested.consumed.map(i => i.key).sort()).toEqual(['gloves', 'hyperstone', 'javelin'])
  expect(nested.cost).toBe(5500 - 900 - 2000 - 450)
  const treads = purchasePlan(item('power_treads'), [item('boots'), item('robe'), item('gloves')], snapshot.items)
  expect(treads.cost).toBe(0)
  expect(treads.inventory.map(i => i.key)).toEqual(['power_treads'])
  const free = rankPurchases(hero('lina'), [item('boots'), item('robe'), item('gloves')], { ...defaults, itemStates: { power_treads: { treads: 2 } } }, snapshot.items).find(p => p.item.key === 'power_treads')
  expect(free.cost).toBe(0)
  expect(free.efficiency).toBe(Infinity)
  const changedAttribute = rankPurchases(hero('lina'), [item('boots'), item('robe'), item('gloves')], defaults, snapshot.items).find(p => p.item.key === 'power_treads')
  expect(changedAttribute.delta).toBeLessThan(0)
  expect(changedAttribute.efficiency).toBe(-Infinity)
})

test('gold efficiency measures marginal DPS and upgrades remain available with six occupied slots', () => {
  const inventory = [item('lesser_crit'), ...Array(5).fill(item('branches'))]
  const ranked = rankPurchases(hero('lina'), inventory, defaults, snapshot.items)
  const daedalus = ranked.find(p => p.item.key === 'greater_crit')
  expect(daedalus.cost).toBe(3200)
  expect(daedalus.inventory).toHaveLength(6)
  expect(daedalus.delta).toBeCloseTo(calculate(hero('lina'), daedalus.inventory, defaults).dps - calculate(hero('lina'), inventory, defaults).dps)
  expect(daedalus.efficiency).toBeCloseTo(daedalus.delta * 1000 / 3200)
  expect(ranked.some(p => p.item.key === 'rapier')).toBe(false)
})

test('unverified effects are excluded and an unverified equipped effect pauses ranking', () => {
  expect(rankPurchases(hero('lina'), [], defaults, snapshot.items).some(p => p.item.key === 'revenants_brooch')).toBe(false)
  expect(calc('lina', ['revenants_brooch']).warnings).not.toHaveLength(0)
  expect(rankPurchases(hero('lina'), [item('revenants_brooch')], defaults, snapshot.items)).toEqual([])
  expect(calc('lina', ['maelstrom', 'mjollnir']).warnings).toEqual([])
  expect(calc('lina', ['monkey_king_bar', 'javelin']).warnings).toEqual([])
})

test('snapshot balance numbers can change but unreviewed effect changes cannot rank', () => {
  const balanced = { ...item('greater_crit'), cost: 5300, values: { ...item('greater_crit').values, bonus_damage: [90] } }
  expect(itemLimitation(balanced, hero('lina'), defaults)).toBeUndefined()
  const reworked = { ...balanced, description: 'A new damage mechanic.' }
  expect(itemLimitation(reworked, hero('lina'), defaults)).toMatch(/differ from the supported version/)
  const newField = { ...balanced, values: { ...balanced.values, new_proc: [100] } }
  expect(itemLimitation(newField, hero('lina'), defaults)).toMatch(/differ from the supported version/)
  expect(rankPurchases(hero('lina'), [], defaults, [reworked])).toEqual([])
})

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
  await page.route('https://cdn.cloudflare.steamstatic.com/**', route => route.abort())
})

test('build, buffs, search and upgrade purchase work through the UI', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  await expect(page.getByTestId('dota-dps')).toHaveText('34')
  await page.getByLabel('Level', { exact: true }).fill('18')
  await page.getByLabel('Fiery Soul level').selectOption('4')
  const before = Number((await page.getByTestId('dota-dps').textContent()).replaceAll(',', ''))
  await page.getByLabel('Search items', { exact: true }).fill('Crystalys')
  await page.getByRole('button', { name: 'Buy Crystalys', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Remove Crystalys from slot 1' })).toBeVisible()
  expect(Number((await page.getByTestId('dota-dps').textContent()).replaceAll(',', ''))).toBeGreaterThan(before)
  await page.getByLabel('Search items', { exact: true }).fill('Daedalus')
  const row = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Buy Daedalus', exact: true }) })
  await expect(row).toContainText('3,200')
  await expect(row).toContainText('Uses Crystalys')
  await page.getByRole('button', { name: 'Buy Daedalus', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Remove Daedalus from slot 1' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Remove Crystalys/ })).toHaveCount(0)
  await page.getByLabel('Your hero').selectOption('windrunner')
  await page.getByLabel('Focus Fire level').selectOption('3')
  await expect(page.getByRole('region', { name: 'Damage result' })).toContainText('DPS')
})

test('shop allows unmodeled items but visibly pauses comparisons', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  await page.getByRole('button', { name: 'All items', exact: true }).click()
  await page.getByLabel('Search items', { exact: true }).fill('revenant')
  await page.getByRole('button', { name: /Equip Revenant/ }).click()
  await expect(page.getByText('Some selected effects are excluded. Rankings are paused.')).toBeVisible()
  await page.getByRole('button', { name: 'Compare purchases' }).click()
  await expect(page.getByText('Disable the unsupported effect or remove the item to resume comparisons.')).toBeVisible()
  await page.getByRole('button', { name: /Remove Revenant/ }).click()
  await expect(page.getByText('Some selected effects are excluded. Rankings are paused.')).toHaveCount(0)
})

for (const width of [320, 375, 768, 1280]) {
  test(`calculator stays within the viewport at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/#/tools/dota?patch=7.41f')
    await expect(page.getByTestId('dota-dps')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.getByRole('button', { name: 'All items', exact: true }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    for (const name of ['Power Treads', 'Armlet of Mordiggian', 'Desolator']) {
      await page.getByLabel('Search items', { exact: true }).fill(name)
      await page.getByRole('button', { name: `Equip ${name}`, exact: true }).click()
    }
    await page.getByRole('button', { name: 'Compare purchases', exact: true }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    for (const name of ['Power Treads', 'Armlet', 'Desolator']) {
      await page.getByLabel('Search items', { exact: true }).fill(name)
      expect(await page.locator('.dota-table-wrap').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    }
    if (width === 1280 || width === 375) await page.screenshot({ path: `test-results/dota-${width}.png`, fullPage: true })
  })
}

test('item states are independent and purchases capture preview state without changing owned items', () => {
  const settings = { ...defaults, itemStates: { armlet: { active: true }, power_treads: { treads: 2 } } }
  const owned = [equipItem(item('armlet'), { ...defaults, itemStates: { armlet: { active: false } } }), equipItem(item('power_treads'), defaults)]
  expect(calculate(hero('lina'), owned, settings).dps).toBe(calculate(hero('lina'), owned, defaults).dps)
  const candidate = rankPurchases(hero('lina'), owned, settings, snapshot.items).find(p => p.item.key === 'power_treads')
  expect(candidate.inventory.map(i => i.state.treads)).toEqual([1, 1, 2])
  expect(calculate(hero('lina'), candidate.inventory, defaults).dps).toBe(candidate.result.dps)
  const armletOnly = calc('lina', ['armlet', 'mask_of_madness'], { ...settings, itemStates: { ...settings.itemStates, mask_of_madness: { active: false } } })
  const both = calc('lina', ['armlet', 'mask_of_madness'], { itemStates: { armlet: { active: true }, mask_of_madness: { active: true } } })
  expect(both.attackDamage).toBe(armletOnly.attackDamage)
  expect(both.attackSpeed - armletOnly.attackSpeed).toBe(100)
})

test('Desolator bonus damage is manual, capped, and participates in purchase efficiency', () => {
  const settings = { ...defaults, itemStates: { desolator: { desolatorDamage: 17 } } }
  const result = calc('lina', ['desolator'], settings)
  expect(result.attackDamage - calc('lina', ['desolator']).attackDamage).toBe(5)
  const capped = calc('lina', ['desolator'], { itemStates: { desolator: { desolatorDamage: 999 } } })
  expect(capped.attackDamage - calc('lina', ['desolator'], { itemStates: { desolator: { desolatorDamage: 0 } } }).attackDamage).toBe(value(item('desolator'), 'max_damage'))
  const purchase = rankPurchases(hero('lina'), [], settings, snapshot.items).find(p => p.item.key === 'desolator')
  expect(purchase.result.dps).toBe(result.dps)
  expect(purchase.inventory[0].state.desolatorDamage).toBe(17)
})

test('target estimates advance by either level or current gold, with bounded monotonic defenses', () => {
  expect(recommendedTarget(1, 0)).toMatchObject({ armor: 3, resistance: 25 })
  expect(recommendedTarget(18, 0)).toMatchObject({ armor: 16, resistance: 33 })
  expect(recommendedTarget(1, 10000)).toMatchObject({ armor: 16, resistance: 33 })
  expect(recommendedTarget(18, 10000)).toEqual(recommendedTarget(18, 0))
  expect(recommendedTarget(-10, -1)).toEqual(recommendedTarget(1, 0))
  expect(recommendedTarget(100, 999999)).toMatchObject({ armor: 28, resistance: 40 })
  for (let level = 2; level <= 30; level++) {
    expect(recommendedTarget(level, 0).armor).toBeGreaterThanOrEqual(recommendedTarget(level - 1, 0).armor)
    expect(recommendedTarget(level, 0).resistance).toBeGreaterThanOrEqual(recommendedTarget(level - 1, 0).resistance)
  }
})

test('row and inventory buff toggles preserve separate states and affect the right DPS', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  await page.getByLabel('Armor', { exact: true }).fill('0')
  const dps = page.getByTestId('dota-dps')
  const original = await dps.textContent()
  await page.getByLabel('Search items', { exact: true }).fill('Armlet')
  const row = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Buy Armlet of Mordiggian', exact: true }) })
  await expect(row.getByRole('button', { name: /Unholy Strength/ })).toHaveAttribute('aria-pressed', 'true')
  await row.getByRole('button', { name: /Unholy Strength/ }).click()
  const offRow = await row.textContent()
  await row.getByRole('button', { name: /Unholy Strength/ }).click()
  await expect(row.getByRole('button', { name: /Unholy Strength/ })).toHaveAttribute('aria-pressed', 'true')
  expect(await row.textContent()).not.toBe(offRow)
  await expect(dps).toHaveText(original)
  await page.getByRole('button', { name: 'Buy Armlet of Mordiggian', exact: true }).click()
  const slot = page.getByRole('group', { name: 'Inventory slot 1', exact: true })
  await expect(slot.getByRole('button', { name: /Unholy Strength/ })).toHaveAttribute('aria-pressed', 'true')
  const onDps = await dps.textContent()
  await row.getByRole('button', { name: /Unholy Strength/ }).click()
  await expect(dps).toHaveText(onDps)
  await slot.getByRole('button', { name: /Unholy Strength/ }).click()
  expect(Number(await dps.textContent())).toBeLessThan(Number(onDps))
  await page.getByRole('button', { name: 'All items', exact: true }).click()
  await page.getByRole('button', { name: 'Equip Armlet of Mordiggian', exact: true }).click()
  const second = page.getByRole('group', { name: 'Inventory slot 2', exact: true })
  await second.getByRole('button', { name: /Unholy Strength/ }).click()
  await expect(slot.getByRole('button', { name: /Unholy Strength/ })).toHaveAttribute('aria-pressed', 'false')
})

test('Treads icons cycle separately in rows and inventory, and Desolator keeps manual damage', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  await page.getByLabel('Search items', { exact: true }).fill('Power Treads')
  const rowIcon = page.locator('.dota-item-name img')
  await expect(rowIcon).toHaveAttribute('src', /power_treads_agi.png$/)
  await page.getByRole('button', { name: /Power Treads: Agility/ }).click()
  await expect(rowIcon).toHaveAttribute('src', /power_treads_int.png$/)
  await page.getByRole('button', { name: 'Buy Power Treads', exact: true }).click()
  const slot = page.getByRole('group', { name: 'Inventory slot 1', exact: true })
  await expect(slot.locator('img')).toHaveAttribute('src', /power_treads_int.png$/)
  await slot.getByRole('button', { name: 'Cycle equipped Power Treads attribute' }).click()
  await expect(slot.locator('img')).toHaveAttribute('src', /power_treads_str.png$/)
  await expect(rowIcon).toHaveAttribute('src', /power_treads_int.png$/)
  await slot.getByRole('button', { name: /Power Treads: Strength/ }).click()
  await expect(slot.locator('img')).toHaveAttribute('src', /power_treads_agi.png$/)
  await page.getByLabel('Search items', { exact: true }).fill('Desolator')
  await expect(page.getByLabel('Desolator bonus damage')).toHaveValue('12')
  await page.getByLabel('Desolator bonus damage').fill('17')
  await page.getByRole('button', { name: 'Buy Desolator', exact: true }).click()
  const deso = page.getByRole('group', { name: 'Inventory slot 2', exact: true })
  await expect(deso.getByLabel('Desolator bonus damage')).toHaveValue('17')
  await deso.getByLabel('Desolator bonus damage').fill('999')
  await expect(deso.getByLabel('Desolator bonus damage')).toHaveValue(String(value(item('desolator'), 'max_damage')))
  await page.getByLabel('Level', { exact: true }).fill('18')
  await expect(deso.getByLabel('Desolator bonus damage')).toHaveValue('30')
  await page.getByRole('button', { name: 'Remove Power Treads from slot 1' }).click()
  await expect(page.getByRole('button', { name: 'Remove Desolator from slot 1' })).toBeVisible()
})

test('dummy recommendations follow the build until either defense is edited, and reset restores auto mode', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  const armor = page.getByLabel('Armor', { exact: true })
  const resistance = page.getByLabel('Magic resistance (%)', { exact: true })
  await expect(armor).toHaveValue('3')
  await expect(resistance).toHaveValue('25')
  await page.getByLabel('Search items', { exact: true }).fill('Daedalus')
  await page.getByRole('button', { name: 'Buy Daedalus', exact: true }).click()
  expect(Number(await armor.inputValue())).toBeGreaterThan(3)
  await page.getByLabel('Level', { exact: true }).fill('18')
  await expect(armor).toHaveValue('16')
  await expect(resistance).toHaveValue('33')
  await armor.fill('0')
  await page.getByLabel('Level', { exact: true }).fill('25')
  await page.getByLabel('Your hero').selectOption('windrunner')
  await expect(armor).toHaveValue('0')
  await expect(resistance).toHaveValue('33')
  await expect(page.getByText(/Manual defenses/)).toBeVisible()
  await page.getByRole('button', { name: 'Use recommended values' }).click()
  await expect(armor).toHaveValue('23')
  await expect(resistance).toHaveValue('36')
  await resistance.fill('0')
  await page.getByLabel('Level', { exact: true }).fill('1')
  await page.getByRole('button', { name: 'Remove Daedalus from slot 1' }).click()
  await expect(armor).toHaveValue('23')
  await expect(resistance).toHaveValue('0')
  await page.getByRole('button', { name: 'Use recommended values' }).click()
  await expect(armor).toHaveValue('3')
  await expect(resistance).toHaveValue('25')
})


test('attribute orbs follow spare-point levels and cap early allocations without double counting', () => {
  const expected = { 1: 0, 14: 0, 15: 1, 16: 2, 17: 3, 18: 3, 19: 4, 20: 5, 21: 6, 22: 7, 25: 7, 30: 7 }
  for (const [level, points] of Object.entries(expected)) {
    expect(automaticAttributePoints(Number(level))).toBe(points)
    const result = calc('lina', [], { level: Number(level) })
    result.attributes.forEach((stat, index) => expect(stat).toBeCloseTo(hero('lina').attributes[index] + hero('lina').gains[index] * (Number(level) - 1) + points * 2))
  }
  expect(spentAttributePoints(2, 7)).toBe(1)
  expect(spentAttributePoints(19, 1)).toBe(4)
  expect(spentAttributePoints(19, 4)).toBe(4)
  expect(spentAttributePoints(30, 99)).toBe(7)
})

test('Radiance burn respects toggles, resistance and amplification without scaling with attacks or copies', () => {
  const on = calc('lina', ['radiance'])
  const off = calc('lina', ['radiance'], { itemStates: { radiance: { active: false } } })
  expect(on.radianceBurn).toBe(45)
  expect(on.dps - off.dps).toBeCloseTo(45)
  expect(on.physical).toBe(off.physical)
  expect(calc('lina', ['radiance', 'moon_shard']).radianceBurn).toBe(45)
  expect(calc('lina', ['radiance', 'radiance']).radianceBurn).toBe(45)
  expect(calc('lina', ['radiance', 'kaya']).radianceBurn).toBeCloseTo(49.5)
  expect(calc('lina', ['radiance'], { resistance: 100 }).radianceBurn).toBe(0)
  expect(calc('windrunner', ['radiance'], { level: 18, focusFire: 3 }).radianceBurn).toBe(45)
  const owned = [equipItem(item('radiance'), defaults), equipItem(item('radiance'), { ...defaults, itemStates: { radiance: { active: false } } })]
  expect(calculate(hero('lina'), owned, defaults).radianceBurn).toBe(45)
  const purchase = rankPurchases(hero('lina'), [], defaults, snapshot.items).find(p => p.item.key === 'radiance')
  expect(purchase.result.radianceBurn).toBe(45)
  expect(purchase.delta).toBeCloseTo(on.dps - calc().dps)
})

test('upgrade icons stay visible, toggle independently, and leave the six inventory slots free', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  const group = page.getByRole('group', { name: 'Consumed upgrades' })
  await expect(group.locator('.dota-upgrade-ownership')).toHaveCount(3)
  const buttons = await group.locator('.dota-upgrade-ownership').all()
  const bounds = await Promise.all(buttons.map(button => button.boundingBox()))
  expect(Math.max(...bounds.map(b => b.y)) - Math.min(...bounds.map(b => b.y))).toBeLessThan(1)
  for (const button of buttons) {
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
  }
  await expect(page.getByRole('button', { name: /Empty inventory slot/ })).toHaveCount(6)
  await expect(page.getByLabel('Flame Cloak active (requires Scepter)')).toBeEnabled()
  await buttons[0].click()
  await expect(buttons[1]).toHaveAttribute('aria-pressed', 'true')
  await expect(buttons[2]).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Flame Cloak active (requires Scepter)')).toBeDisabled()
})

test('attribute point orbs auto-fill, allow early allocation, and follow level changes', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  const orbs = page.getByRole('group', { name: 'Attribute skill points' })
  await expect(orbs.getByRole('button')).toHaveCount(7)
  await expect(orbs.locator('[aria-pressed=true]')).toHaveCount(0)
  await page.getByLabel('Level', { exact: true }).fill('17')
  await expect(orbs.locator('[aria-pressed=true]')).toHaveCount(3)
  await page.getByLabel('Level', { exact: true }).fill('21')
  await expect(orbs.locator('[aria-pressed=true]')).toHaveCount(6)
  await page.getByLabel('Level', { exact: true }).fill('22')
  await expect(orbs.locator('[aria-pressed=true]')).toHaveCount(7)
  await page.getByLabel('Level', { exact: true }).fill('4')
  await expect(orbs.locator('[aria-pressed=true]')).toHaveCount(0)
  await orbs.getByRole('button', { name: 'Attribute point 2', exact: true }).click()
  await expect(orbs.locator('[aria-pressed=true]')).toHaveCount(2)
  await expect(page.getByText('+4 to each stat', { exact: true })).toBeVisible()
  await orbs.getByRole('button', { name: 'Attribute point 2', exact: true }).click()
  await expect(orbs.locator('[aria-pressed=true]')).toHaveCount(1)
})

test('Radiance and mana defaults participate in DPS and their toggles update the result', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  await expect(page.getByLabel('Replenishing mana (enables Mana Break)')).toBeChecked()
  await page.getByLabel('Armor', { exact: true }).fill('0')
  await page.getByLabel('Search items', { exact: true }).fill('Radiance')
  const row = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Buy Radiance', exact: true }) })
  await expect(row.getByRole('button', { name: 'Radiance: Burn', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Buy Radiance', exact: true }).click()
  await expect(page.getByText('Includes 45 Radiance burn DPS · target in range')).toBeVisible()
  const dps = page.getByTestId('dota-dps')
  const on = Number(await dps.textContent())
  await page.getByRole('group', { name: 'Inventory slot 1', exact: true }).getByRole('button', { name: 'Radiance: Burn', exact: true }).click()
  expect(on - Number(await dps.textContent())).toBeCloseTo(45)
  await page.getByLabel('Search items', { exact: true }).fill('Diffusal Blade')
  await page.getByRole('button', { name: 'Buy Diffusal Blade', exact: true }).click()
  const mana = Number(await dps.textContent())
  await page.getByLabel('Replenishing mana (enables Mana Break)').uncheck()
  expect(Number(await dps.textContent())).toBeLessThan(mana)
})

test('desktop DPS and dummy cards align and remain visible while browsing purchases', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/#/tools/dota?patch=7.41f')
  const result = page.getByRole('region', { name: 'Damage result' })
  const dummy = page.getByRole('region', { name: 'Target dummy' })
  const a = await result.boundingBox()
  const b = await dummy.boundingBox()
  expect(Math.abs(a.y - b.y)).toBeLessThan(1)
  expect(a.x + a.width).toBeLessThan(b.x)
  await page.evaluate(() => window.scrollTo(0, 550))
  await expect(result).toBeInViewport({ ratio: 1 })
  await expect(dummy).toBeInViewport({ ratio: 1 })
  await expect(result).not.toContainText('magic resistance')
})

for (const width of [375, 1280]) {
  test(`item details float without shifting the list and restore focus at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/#/tools/dota?patch=7.41f')
    await page.getByLabel('Search items', { exact: true }).fill('Daedalus')
    const trigger = page.getByRole('button', { name: 'Details for Daedalus', exact: true })
    await trigger.scrollIntoViewIfNeeded()
    const before = await page.locator('.dota-table-wrap').evaluate(el => ({ top: el.getBoundingClientRect().top, scroll: el.scrollTop, page: window.scrollY }))
    await trigger.click()
    const popup = page.getByRole('dialog', { name: 'Item details' })
    await expect(popup).toBeVisible()
    await expect(popup).toContainText('Daedalus')
    await expect(page.getByRole('button', { name: 'Close item details' })).toBeFocused()
    expect(await page.locator('.dota-table-wrap').evaluate(el => ({ top: el.getBoundingClientRect().top, scroll: el.scrollTop, page: window.scrollY }))).toEqual(before)
    const bounds = await popup.boundingBox()
    expect(bounds.x).toBeGreaterThanOrEqual(0)
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(900)
    await page.keyboard.press('Escape')
    await expect(popup).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await trigger.click()
    await page.getByRole('button', { name: 'Close item details' }).click()
    await expect(trigger).toBeFocused()
    await trigger.click()
    await page.getByLabel('Armor', { exact: true }).click()
    await expect(popup).toHaveCount(0)
    await expect(page.getByLabel('Armor', { exact: true })).toBeFocused()
    await page.getByRole('button', { name: 'Buy Daedalus', exact: true }).click()
    await page.getByRole('button', { name: 'Inspect Daedalus', exact: true }).click()
    await expect(popup).toContainText('Daedalus')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Inspect Daedalus', exact: true })).toBeFocused()
  })
}


test('popup stats distinguish equipped bonuses, hero variants, and ability values', () => {
  expect(itemStats(item('ultimate_scepter'), hero('lina'))).toEqual(expect.arrayContaining([
    { key: 'bonus_all_stats', label: 'All attributes', value: '+10' },
    { key: 'bonus_health', label: 'Health', value: '+175' },
    { key: 'bonus_mana', label: 'Mana', value: '+175' },
  ]))
  expect(itemStats(item('hurricane_pike'), hero('lina')).some(stat => stat.key === 'bonus_attack_speed')).toBe(false)
  expect(itemStats(item('ancient_janggo'), hero('lina')).some(stat => stat.key === 'bonus_attack_speed_pct')).toBe(false)
  expect(itemStats(item('butterfly'), hero('lina'))).toContainEqual({ key: 'bonus_attack_speed_pct', label: 'Base + agility attack speed', value: '+20%' })
  expect(itemStats(item('phase_boots'), hero('lina'))).toContainEqual({ key: 'bonus_damage_range', label: 'Attack damage', value: '+12' })
  expect(itemStats(item('phase_boots'), hero('axe'))).toContainEqual({ key: 'bonus_damage_melee', label: 'Attack damage', value: '+18' })
  expect(itemAbilities(item('greater_crit'))[0].text).toBe('Grants each attack a 30% chance to deal 225% damage.')
  expect(itemAbilities(item('dagon_5'))[0].text).toContain('Damage: 800')
  expect(itemAbilities(item('radiance'))[0].text).toContain('60 magical damage per second')
})

test('popup shows readable stats and the inspected inventory item’s own bonus', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  await page.getByLabel('Search items', { exact: true }).fill('Butterfly')
  await page.getByRole('button', { name: 'Details for Butterfly', exact: true }).click()
  const popup = page.getByRole('dialog', { name: 'Item details' })
  await expect(popup.getByRole('region', { name: 'Item stats' })).toContainText('Agility+30')
  await expect(popup).toContainText('Evasion+35%')
  await expect(popup).toContainText('Base + agility attack speed+20%')
  await page.keyboard.press('Escape')
  await page.getByLabel('Search items', { exact: true }).fill('Desolator')
  await page.getByRole('button', { name: 'Buy Desolator', exact: true }).click()
  await page.getByRole('group', { name: 'Inventory slot 1', exact: true }).getByLabel('Desolator bonus damage').fill('23')
  await page.getByRole('button', { name: 'Inspect Desolator', exact: true }).click()
  await expect(popup).toContainText('Attack damage+55')
  await expect(popup).toContainText('Selected Soul Stealer bonus: +23 damage')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Details for Desolator', exact: true }).click()
  await expect(popup).toContainText('Selected Soul Stealer bonus: +12 damage')
})


test('purchase rows buy once while details, attribute toggles and bonus inputs remain independent', async ({ page }) => {
  await page.goto('/#/tools/dota?patch=7.41f')
  await page.getByLabel('Search items', { exact: true }).fill('Power Treads')
  await page.getByRole('button', { name: 'Details for Power Treads', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Item details' })).toContainText('Power Treads')
  await expect(page.getByRole('button', { name: /Empty inventory slot/ })).toHaveCount(6)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Power Treads: Agility/ }).click()
  await expect(page.getByRole('button', { name: /Empty inventory slot/ })).toHaveCount(6)
  const row = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'Buy Power Treads', exact: true }) })
  await row.locator('td.dota-gold').click()
  await expect(page.getByRole('button', { name: /Empty inventory slot/ })).toHaveCount(5)
  await expect(page.getByRole('group', { name: 'Inventory slot 1', exact: true }).locator('img')).toHaveAttribute('src', /power_treads_int.png$/)
  await page.getByLabel('Search items', { exact: true }).fill('Desolator')
  await page.getByLabel('Desolator bonus damage').fill('20')
  await expect(page.getByRole('button', { name: /Empty inventory slot/ })).toHaveCount(5)
  await page.getByRole('button', { name: 'Buy Desolator', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: /Empty inventory slot/ })).toHaveCount(4)
  await expect(page.getByRole('group', { name: 'Inventory slot 2', exact: true }).getByLabel('Desolator bonus damage')).toHaveValue('20')
})
