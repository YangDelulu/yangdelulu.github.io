import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { newEggPop, eggEconomy, emptyEggPop, eggKey, previewAtSouls, moveTimelineStep, abilityState, editablePlan, editAbilityOrder, plannedSkills, abilityValues, heroStats, investment, newPlan, parsePlan, purchase, skillState, timeline } from '../src/features/deadlock/model.ts'

const data = JSON.parse(readFileSync(new URL('../src/data/deadlock.json', import.meta.url), 'utf8'))
const hero = data.heroes.find(h => h.key === 'hero_inferno')
const buy = item => ({ kind: 'buy', item, atSouls: 0 })
const wait = atSouls => ({ kind: 'wait', atSouls })

async function loadSavedPlan(page, plan) {
  await page.evaluate(value => localStorage.setItem('deadlock-breakpoints-v1', JSON.stringify(value)), plan)
  await page.reload()
}

async function scrubSlider(slider, souls) {
  await slider.evaluate((node, value) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(node, String(value))
    node.dispatchEvent(new Event('input', { bubbles: true }))
  }, souls)
}

async function dragPurchase(page, index, target, wholeItem = false) {
  const handle = wholeItem ? page.locator('.dl-checkpoint').nth(index) : page.locator(`[data-dl-move="${index}"]`)
  await handle.scrollIntoViewIfNeeded()
  const start = await handle.boundingBox()
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
  await page.mouse.down()
  await page.mouse.move(start.x + start.width / 2 + 12, start.y + start.height / 2, { steps: 3 })
  await expect(page.locator('.dl-is-dragging')).toBeVisible()
  await target.scrollIntoViewIfNeeded()
  const end = await target.boundingBox()
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect(page.locator('.dl-is-dragging')).toHaveCount(0)
}

test('bundled artwork has explicit coverage and matches the pinned asset manifest', () => {
  const art = JSON.parse(readFileSync(new URL('../src/data/deadlock-art.json', import.meta.url), 'utf8'))
  expect(art.source.gameRevision).toBe(data.source.revision)
  expect(art.items.upgrade_improved_spirit).toBeTruthy()
  for (const item of data.items) expect(!!art.items[item.key] || art.missing.includes(`items/${item.key}`), item.name).toBe(true)
  for (const [path, hash] of Object.entries(art.sha256)) {
    const bytes = readFileSync(new URL(`../public/${path}`, import.meta.url))
    expect(bytes.subarray(0, 8).toString('hex'), path).toBe('89504e470d0a1a0a')
    expect(createHash('sha256').update(bytes).digest('hex'), path).toBe(hash)
  }
})

test('purchases earn only missing funds, respect starting wallet, and line up AP with tiers', () => {
  const p = { ...newPlan(data), skillOrder: [0, 0, 0], steps: [buy('upgrade_improved_spirit'), buy('upgrade_clip_size'), wait(6000)] }
  const t = timeline(p, data)
  expect(t.rows[0].souls).toBe(200)
  expect(t.rows[0].progression.level).toBe(2)
  expect(t.rows[0].skills.ranks).toEqual([1, 0, 0, 0])
  expect(t.rows[0].skills.remaining).toBe(0)
  expect(t.rows[1].souls).toBe(1000)
  expect(t.rows[1].progression.level).toBe(4)
  expect(t.rows[1].skills.remaining).toBe(1)
  expect(t.rows[2].skills.ranks).toEqual([3, 0, 0, 0])
  expect(t.rows[2].skills.achieved.map(a => a.souls)).toEqual([200, 2000, 6000])
  expect(t.rows[2].wallet).toBe(5000)
  expect(t.rows[2].spent).toBe(1600)
})

test('unlock currency is independent of AP; ultimate queues wait for its unlock', () => {
  expect(skillState(hero, 900, [0, 0], [1, 0, 2, 3], [1, 2, 5]).ranks).toEqual([1, 0, 0, 0])
  const early = skillState(hero, 2600, [3, 0], [0, 1, 2, 3], [1, 2, 5])
  expect(early.ranks).toEqual([0, 0, 0, 0])
  expect(early.remaining).toBe(4)
  const unlocked = skillState(hero, 3200, [3, 0], [0, 1, 2, 3], [1, 2, 5])
  expect(unlocked.ranks).toEqual([1, 0, 0, 1])
  expect(unlocked.achieved.map(a => a.souls)).toEqual([3200, 3200])
  const full = skillState(hero, 1_000_000, [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3], [0, 1, 2, 3], [1, 2, 5])
  expect(full.ranks).toEqual([3, 3, 3, 3])
  expect(full.spent).toBe(32)
  expect(full.remaining).toBe(0)
})

test('upgrading uses marginal price and replaces investment; refunds never add XP', () => {
  const child = data.items.find(i => i.key === 'upgrade_improved_spirit')
  const parent = data.items.find(i => i.components.includes(child.key))
  const grandparent = data.items.find(i => i.components.includes(parent.key))
  expect(parent).toBeTruthy()
  expect(purchase(parent, [child.key], data).cost).toBe(parent.cost - child.cost)
  expect(purchase(child, [parent.key], data).error).toContain('upgrade')
  if (grandparent) expect(purchase(grandparent, [child.key], data).cost).toBe(grandparent.cost - child.cost)
  const p = { ...newPlan(data), openingWallet: 0, steps: [buy(child.key), buy(parent.key), { kind: 'sell', item: parent.key, atSouls: 0 }, buy(child.key)] }
  const t = timeline(p, data)
  expect(t.rows[1].souls).toBe(parent.cost)
  expect(t.rows[1].owned).toEqual([parent.key])
  expect(t.rows[1].investment.spirit.amount).toBe(parent.cost)
  expect(t.rows[2].souls).toBe(parent.cost)
  expect(t.rows[2].wallet).toBe(parent.cost / 2)
  expect(t.rows[2].investment.spirit.bonus).toBe(0)
  expect(t.rows[3].souls).toBe(parent.cost)
  expect(t.rows[3].owned).toEqual([child.key])
})

test('investment bonuses use exact thresholds and highest total, with every hero own table', () => {
  for (const h of data.heroes) {
    for (const cat of ['weapon', 'vitality', 'spirit']) {
      const items = data.items.filter(i => i.category === cat && i.tier === 1).slice(0, 6)
      expect(items.length).toBe(6)
      expect(investment(h, [], data)[cat].bonus).toBe(0)
      expect(investment(h, items.slice(0, 1).map(i => i.key), data)[cat].bonus).toBe(h.bonuses[cat][0].bonus)
      const at4800 = investment(h, items.map(i => i.key), data)[cat]
      expect(at4800.amount).toBe(4800)
      expect(at4800.bonus).toBe(h.bonuses[cat].find(r => r.souls === 4800).bonus)
    }
  }
})

test('hero boon growth, percentage vitality and flat item stats have independent arithmetic', () => {
  const p = { ...newPlan(data), openingWallet: 0, steps: [buy('upgrade_improved_spirit'), wait(6000)] }
  const t = timeline(p, data), s = heroStats(hero, t.final, data)
  expect(t.final.progression.boons).toBe(11)
  expect(s.spirit).toBeCloseTo(11 * 1.1 + 7 + 10)
  const healthPerBoon = hero.growth.MODIFIER_VALUE_BASE_HEALTH_FROM_LEVEL
  const damagePerBoon = hero.growth.MODIFIER_VALUE_BASE_BULLET_DAMAGE_FROM_LEVEL
  expect(s.health).toBeCloseTo(hero.base.EMaxHealth + 11 * healthPerBoon)
  expect(s.bullet).toBeCloseTo(hero.weapon.m_flBulletDamage + 11 * damagePerBoon)
  const healthItem = data.items.find(i => i.category === 'vitality' && Object.values(i.stats).some(p => p.modifier === 'MODIFIER_VALUE_HEALTH_MAX') && i.tier === 1)
  const cp = timeline({ ...newPlan(data), steps: [buy(healthItem.key)] }, data).final
  const hs = heroStats(hero, cp, data)
  const flat = Object.values(healthItem.stats).filter(p => p.modifier === 'MODIFIER_VALUE_HEALTH_MAX').reduce((n, p) => n + p.value, 0)
  expect(hs.health).toBeCloseTo((hero.base.EMaxHealth + cp.progression.boons * healthPerBoon) * (1 + cp.investment.vitality.bonus / 100) + flat)
})

test('all roster base stats stay finite; hero spirit scaling and ability tier bonuses resolve', () => {
  for (const h of data.heroes) {
    const p = { ...newPlan(data), hero: h.key, steps: [buy('upgrade_improved_spirit'), wait(10000)], skillOrder: [0, 0, 0] }
    const cp = timeline(p, data).final, s = heroStats(h, cp, data)
    for (const value of Object.values(s.stats)) expect(Number.isFinite(value), h.name).toBe(true)
    for (const a of h.abilities) for (const value of abilityValues(a, 3, s.stats)) {
      if (value.supported) expect(Number.isFinite(value.computed), `${h.name} ${a.name} ${value.key}`).toBe(true)
    }
    for (const scaling of s.scaling) expect(scaling.value).toBeCloseTo(s.spirit * h.scaling[scaling.stat].flScale)
  }
  const haze = data.heroes.find(h => h.key === 'hero_haze')
  const cp = timeline({ ...newPlan(data), hero: haze.key, steps: [buy('upgrade_improved_spirit')] }, data).final
  const s = heroStats(haze, cp, data)
  expect(s.ammo).toBe(Math.floor(25 + s.spirit * 0.5))
  const fire = hero.abilities[3]
  const damage = abilityValues(fire, 1, { ETechPower: 20 }).find(p => p.key === 'Damage')
  expect(damage.computed).toBeCloseTo(125 + 100 + 20 * 0.974938)
  const unsupported = abilityValues({ ...fire, properties: { Damage: { ...fire.properties.Damage, scale: { _class: 'new_scale_function' } } } }, 0, { ETechPower: 20 })[0]
  expect(unsupported.computed).toBeNull()
})

test('delays keep farmed currency, invalid reorder steps stay visible, malformed saved plans are rejected', () => {
  const p = { ...newPlan(data), steps: [{ ...buy('upgrade_improved_spirit'), atSouls: 6000 }, buy('upgrade_clip_size'), buy('upgrade_clip_size')] }
  const t = timeline(p, data)
  expect(t.rows[1].souls).toBe(6000)
  expect(t.rows[2].error).toBe('Already owned')
  expect(t.rows[2].owned).toEqual(t.rows[1].owned)
  expect(parsePlan(JSON.parse(JSON.stringify(p)), data)).toEqual(p)
  for (const change of [{ openingWallet: NaN }, { unlockOrder: [3, 1, 2, 0] }, { skillOrder: [0, 0, 0, 0] }, { steps: [buy('missing')] }, { steps: [wait(-1)] }]) {
    expect(() => parsePlan({ ...p, ...change }, data)).toThrow()
  }
})

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
})

test('buy, configure future tiers, inspect checkpoints, delay and persist a build', async ({ page }) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('/#/tools/deadlock')
  await expect(page.getByRole('heading', { name: /Breakpoint planner/ })).toBeVisible()
  await page.getByRole('searchbox').fill('Extra Spirit')
  await page.getByRole('button', { name: 'Buy Extra Spirit', exact: true }).click()
  await expect(page.getByTestId('souls-earned')).toHaveText('200')
  await expect(page.getByTestId('unspent-ap')).toHaveText('1')
  await page.getByRole('button', { name: 'Plan Napalm unlock', exact: true }).click()
  await page.getByRole('button', { name: 'Plan Napalm tier 1', exact: true }).click()
  await page.getByRole('button', { name: 'Plan Napalm tier 2', exact: true }).click()
  await page.getByRole('button', { name: 'Plan Napalm tier 3', exact: true }).click()
  await expect(page.getByTestId('unspent-ap')).toHaveText('0')
  await dragPurchase(page, 0, page.getByRole('button', { name: 'Align purchase to Napalm tier 3 at 6,000 souls', exact: true }))
  await expect(page.getByTestId('souls-earned')).toHaveText('6,000')
  await expect(page.locator('.dl-timeline')).toContainText('Napalm T3')
  await expect(page.locator('.dl-ability-event')).toHaveCount(4)
  await expect(page.locator('.dl-ability-event').last()).toContainText('Napalm T3')
  await page.getByRole('button', { name: 'Starting state', exact: true }).click()
  await expect(page.getByTestId('souls-earned')).toHaveText('0')
  await page.getByRole('button', { name: 'Jump to end', exact: true }).click()
  await expect(page.getByTestId('souls-earned')).toHaveText('6,000')
  await page.reload()
  await expect(page.getByTestId('souls-earned')).toHaveText('6,000')
  await expect(page.locator('.dl-upgrade-marker')).toHaveCount(4)
  expect(errors).toEqual([])
})

test('item dialog restores focus and builds save automatically without file controls', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  await page.getByRole('searchbox').fill('Extra Spirit')
  const opener = page.getByRole('button', { name: 'Details for Extra Spirit', exact: true })
  await opener.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close item details' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(opener).toBeFocused()
  await expect(page.getByRole('button', { name: /Import|Export/ })).toHaveCount(0)
  await expect(page.locator('input[type="file"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Buy Extra Spirit', exact: true }).click()
  await expect(page.getByText('● Saved locally', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('deadlock-breakpoints-v1')).steps)).toEqual([buy('upgrade_improved_spirit')])
  await page.reload()
  await expect(page.getByTestId('souls-earned')).toHaveText('200')
  await expect(page.locator('.dl-purchase-row')).toContainText('Extra Spirit')
})

test('ability details show upgrade costs and bonuses and restore keyboard focus', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  const opener = page.getByRole('button', { name: 'Details for Napalm', exact: true })
  await opener.click()
  const dialog = page.getByRole('dialog', { name: 'Napalm ability details' })
  await expect(dialog).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close ability details' })).toBeFocused()
  const lifesteal = hero.abilities[0].upgrades[1].find(effect => effect.label === 'Lifesteal')
  await expect(dialog).toContainText(`+${lifesteal.raw}% Lifesteal`)
  await page.getByRole('button', { name: 'Queue ability unlock', exact: true }).click()
  await page.getByRole('button', { name: 'Queue tier 1 · 1 AP', exact: true }).click()
  await page.getByRole('button', { name: 'Queue tier 2 · 2 AP', exact: true }).click()
  await expect(dialog).toContainText('2,000 souls · Level 6')
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(opener).toBeFocused()
  await expect(page.locator('.dl-upgrade-marker')).toHaveCount(3)
})

test('phone shop and plan tabs support buying, aligning, inspecting and missing-art heroes', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 })
  await page.goto('/#/tools/deadlock')
  await page.getByRole('searchbox').fill('Extra Spirit')
  await page.getByRole('button', { name: 'Buy Extra Spirit', exact: true }).click()
  await page.getByRole('button', { name: /Ability & purchase plan/ }).click()
  await page.getByRole('button', { name: 'Plan Napalm unlock', exact: true }).click()
  for (const rank of [1, 2, 3]) await page.getByRole('button', { name: `Plan Napalm tier ${rank}`, exact: true }).click()
  await dragPurchase(page, 0, page.getByRole('button', { name: 'Align purchase to Napalm tier 3 at 6,000 souls', exact: true }))
  await expect(page.locator('.dl-timing-pin')).toContainText('6,000')
  await expect(page.getByTestId('souls-earned')).toHaveText('6,000')
  await expect(page.locator('.dl-upgrade-reached')).toHaveCount(4)
  await page.getByRole('button', { name: 'Starting state', exact: true }).click()
  await expect(page.locator('.dl-upgrade-reached')).toHaveCount(1)
  await page.getByRole('button', { name: 'Jump to end', exact: true }).click()
  await page.getByLabel('Choose hero').selectOption('hero_baba')
  await expect(page.locator('.dl-hero .dl-icon-fallback')).toBeVisible()
  await expect(page.locator('.dl-ability-table tbody .dl-icon-fallback')).toHaveCount(4)
  await page.getByRole('button', { name: 'Shop', exact: true }).click()
  await expect(page.getByRole('searchbox')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})

for (const width of [320, 375, 768, 1280]) test(`planner fits at ${width}px and supports purchasing without remote data`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 })
  await page.route('https://assets.deadlock-api.com/**', route => route.abort())
  await page.goto('/#/tools/deadlock')
  await expect(page.getByRole('heading', { name: /Breakpoint planner/ })).toBeVisible()
  await page.getByRole('searchbox').fill('Extra Spirit')
  await page.getByRole('button', { name: 'Buy Extra Spirit', exact: true }).click()
  await expect(page.getByTestId('souls-earned')).toHaveText('200')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  await page.screenshot({ path: test.info().outputPath(`deadlock-${width}.png`), fullPage: true })
})


test('explicit unlocks and upgrades use independent currencies and preserve their own priorities', () => {
  const order = [0, 0, 1, 1, 2, 3, 3]
  const opening = abilityState(hero, 0, order, [1, 2, 5])
  expect(opening.unlocked).toEqual([true, false, false, false])
  expect(opening.spent).toBe(0)
  const early = abilityState(hero, 200, order, [1, 2, 5])
  expect(early.ranks).toEqual([1, 0, 0, 0])
  expect(early.pending).toBe(1)
  const ultimate = abilityState(hero, 3200, order, [1, 2, 5])
  expect(ultimate.unlocked).toEqual([true, true, true, true])
  expect(ultimate.ranks).toEqual([1, 1, 0, 1])
  expect(ultimate.events.filter(e => e.kind === 'unlock').map(e => e.souls)).toEqual([0, 500, 1400, 3200])
  expect(ultimate.spent).toBe(3)
  const banked = abilityState(hero, 3200, [], [1, 2, 5])
  expect(banked.unlockRemaining).toBe(4)
  expect(banked.remaining).toBe(4)
  const full = abilityState(hero, 1_000_000, [0, 1, 2, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3], [1, 2, 5])
  expect(full.spent).toBe(32)
  expect(full.ranks).toEqual([3, 3, 3, 3])
  expect(full.unlockRemaining).toBe(0)
  const plan = editAbilityOrder(newPlan(data), order)
  expect(parsePlan(plan, data)).toEqual(plan)
  const repeated = timeline(editAbilityOrder({ ...newPlan(data), steps: [wait(3200), buy('upgrade_improved_spirit'), buy('upgrade_clip_size')] }, order), data)
  expect(repeated.rows[0].events).toHaveLength(ultimate.events.length - opening.events.length)
  expect(repeated.rows[1].events).toEqual([])
  expect(repeated.rows[2].events).toEqual([])
  for (const invalid of [[3], [0, 1, 3], [0, 0, 0, 0, 0], [4], [0.5]]) {
    expect(() => parsePlan({ ...plan, abilityOrder: invalid }, data)).toThrow()
  }
})

test('legacy saved orders migrate without changing reached ranks or unlocks at any hero level', () => {
  for (const h of data.heroes) for (const skillOrder of [[], [3, 0, 0, 1, 2], [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]]) {
    const legacy = { ...newPlan(data), hero: h.key, unlockOrder: [2, 0, 1, 3], skillOrder }
    const migrated = editablePlan(legacy, data)
    for (const l of h.levels) {
      const before = plannedSkills(h, l.souls, legacy, data.rules.upgradeCosts)
      const after = plannedSkills(h, l.souls, migrated, data.rules.upgradeCosts)
      expect(after.ranks, h.name).toEqual(before.ranks)
      expect(after.unlocked, h.name).toEqual(before.unlocked)
      expect(after.remaining, h.name).toBe(before.remaining)
    }
  }
})

test('table cells truncate the order inclusively and details keep their own opener', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  await expect(page.getByRole('button', { name: 'Plan Napalm unlock', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Plan Concussive Combustion unlock', exact: true })).toHaveCount(0)
  for (const action of ['unlock', 'tier 1', 'tier 2', 'tier 3']) await page.getByRole('button', { name: `Plan Napalm ${action}`, exact: true }).click()
  await page.getByRole('button', { name: 'Plan Flame Dash unlock', exact: true }).click()
  await page.getByRole('button', { name: /Undo from Napalm tier 2, point 4/ }).click()
  await expect(page.locator('.dl-upgrade-marker')).toHaveCount(3)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Plan Napalm tier 2', exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Undo from Napalm unlock, point 1/ }).click()
  await expect(page.locator('.dl-upgrade-marker')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Plan Napalm unlock', exact: true })).toBeVisible()
  await page.reload()
  await expect(page.locator('.dl-upgrade-marker')).toHaveCount(0)
})

test('timeline events are sequential with abilities before purchases sharing the same souls', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  const p = editAbilityOrder({ ...newPlan(data), steps: [buy('upgrade_improved_spirit'), buy('upgrade_clip_size'), { ...buy('upgrade_sprint_booster'), atSouls: 2000 }, buy('upgrade_improved_stamina')] }, [0, 1, 2, 3, 0, 0, 0])
  await loadSavedPlan(page, p)
  await expect(page.locator('.dl-ability-event').first()).toContainText('Napalm Unlocked')
  await expect(page.locator('.dl-purchase-row .dl-milestone-card')).toHaveCount(0)
  const events = await page.locator('.dl-timeline > [data-event-souls]').evaluateAll(nodes => nodes.map(node => ({ souls: Number(node.dataset.eventSouls), ability: node.classList.contains('dl-ability-event'), purchase: node.classList.contains('dl-purchase-row'), text: node.textContent })))
  expect(events.map(e => e.souls)).toEqual([...events.map(e => e.souls)].sort((a, b) => a - b))
  for (const souls of [200, 2000]) {
    const same = events.filter(e => e.souls === souls)
    expect(same[0].ability).toBe(true)
    expect(same.findIndex(e => e.purchase)).toBeGreaterThan(0)
  }
  await expect(page.locator('.dl-build')).not.toContainText('Between purchases')
  await expect(page.locator('.dl-build')).not.toContainText('With this purchase')
  // Equal-soul unlock and upgrades are separate consecutive list entries too.
  await page.getByRole('button', { name: 'Move Sprint Boots, step 3', exact: true }).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await expect(page.locator('.dl-ability-event .dl-milestone-card')).toHaveCount(7)
})

test('desktop shop places tiers in four quadrants beside the purchase timeline', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/#/tools/deadlock')
  await expect(page.locator('.dl-shop-tier')).toHaveCount(4)
  const boxes = await page.locator('.dl-shop-tier').evaluateAll(nodes => nodes.map(node => {
    const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width }
  }))
  expect(boxes).toHaveLength(4)
  expect(boxes[0].y).toBe(boxes[1].y)
  expect(boxes[2].y).toBe(boxes[3].y)
  expect(boxes[0].x).toBe(boxes[2].x)
  expect(boxes[1].x).toBeGreaterThan(boxes[0].x)
  expect(boxes[2].y).toBeGreaterThan(boxes[0].y)
  const skills = await page.locator('.dl-skills').boundingBox()
  const shop = await page.locator('.dl-shop').boundingBox()
  expect(skills.y + skills.height).toBeLessThanOrEqual(shop.y)
  expect(skills.width).toBeGreaterThan(shop.width)
})


test('unlock-first and upgrade-first input schedule the same earliest breakpoints', () => {
  for (const h of data.heroes) {
    const unlockFirst = [0, 1, 2, 3, 0, 0, 0, 1]
    const upgradeFirst = [0, 0, 0, 0, 1, 1, 2, 3]
    const full = abilityState(h, 1_000_000, unlockFirst, data.rules.upgradeCosts)
    expect(full.events, h.name).toEqual(abilityState(h, 1_000_000, upgradeFirst, data.rules.upgradeCosts).events)
    const tierOne = full.events.find(e => e.slot === 0 && e.tier === 1)
    expect(tierOne.souls, h.name).toBe(200)
    expect(full.events.filter(e => e.kind === 'unlock').map(e => e.souls)).toEqual([0, 500, 1400, 3200])
    const p = editAbilityOrder({ ...newPlan(data), hero: h.key }, unlockFirst)
    const sorted = editablePlan(p, data)
    expect(sorted.abilityOrder.slice(0, 3)).toEqual([0, 0, 1])
    expect(sorted.skillOrder).toEqual(p.skillOrder)
    expect(sorted.unlockOrder).toEqual(p.unlockOrder)
    expect(editablePlan(sorted, data)).toEqual(sorted)
    for (const l of h.levels) {
      expect(plannedSkills(h, l.souls, sorted, data.rules.upgradeCosts)).toEqual(plannedSkills(h, l.souls, p, data.rules.upgradeCosts))
    }
  }
  // Preserve an intentionally first-priority ultimate upgrade until it unlocks.
  const waiting = abilityState(hero, 2600, [0, 1, 2, 3, 3, 0], data.rules.upgradeCosts)
  expect(waiting.remaining).toBe(4)
  expect(waiting.ranks).toEqual([0, 0, 0, 0])
})

test('choosing all unlocks first automatically moves an early upgrade ahead of future unlocks', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  for (const ability of hero.abilities) await page.getByRole('button', { name: `Plan ${ability.name} unlock`, exact: true }).click()
  await page.getByRole('button', { name: 'Plan Napalm tier 1', exact: true }).click()
  await expect(page.getByRole('button', { name: /Undo from Napalm tier 1, point 2/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Undo from Flame Dash unlock, point 3/ })).toBeVisible()
  const footer = page.locator('.dl-ability-table tfoot td')
  await expect(footer.nth(1)).toContainText('200')
  await expect(footer.nth(2)).toContainText('500')
  await page.getByRole('searchbox').fill('Extra Spirit')
  await expect(page.locator('.dl-item-preview')).toHaveText(/L2.*0 AP/)
  await page.getByRole('button', { name: 'Buy Extra Spirit', exact: true }).click()
  await expect(page.getByTestId('unspent-ap')).toHaveText('0')
  await expect(page.locator('.dl-upgrade-reached')).toHaveCount(2)
  await expect(page.locator('.dl-ability-event').filter({ hasText: 'Napalm T1' })).toContainText('Napalm T1')
  await expect(page.locator('.dl-ability-event').filter({ hasText: 'Napalm T1' })).toContainText('200souls')
  await page.reload()
  await expect(page.getByRole('button', { name: /Undo from Napalm tier 1, point 2/ })).toBeVisible()
  await page.getByRole('button', { name: /Undo from Flame Dash unlock, point 3/ }).click()
  await expect(page.locator('.dl-upgrade-marker')).toHaveCount(2)
  await expect(page.getByTestId('unspent-ap')).toHaveText('0')
  await page.getByRole('button', { name: /Undo from Napalm tier 1, point 2/ }).click()
  await expect(page.getByTestId('unspent-ap')).toHaveText('1')
})


test('dragging purchases recalculates recipes, wallet, levels and category events', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  const child = data.items.find(i => i.key === 'upgrade_improved_spirit')
  const parent = data.items.find(i => i.components.includes(child.key))
  const p = editAbilityOrder({ ...newPlan(data), steps: [buy(child.key), buy('upgrade_clip_size'), buy(parent.key)] }, [0, 0])
  await loadSavedPlan(page, p)
  await expect(page.locator('.dl-purchase-row')).toHaveCount(3)
  await expect(page.locator('.dl-purchase-row .dl-row-breakpoints')).toHaveCount(0)
  await expect(page.locator('.dl-investment-event')).not.toHaveCount(0)
  await expect(page.getByText('Adjust timing', { exact: true })).toHaveCount(0)
  await dragPurchase(page, 1, page.locator('.dl-drop-gap[data-dl-drop="0:"]'), true)
  await expect(page.locator('.dl-purchase-row').first()).toContainText('Extended Magazine')
  await expect(page.locator('.dl-purchase-row').nth(1)).toContainText('Extra Spirit')
  await expect(page.locator('.dl-purchase-row').last()).toContainText(`${(parent.cost - child.cost).toLocaleString()} paid`)
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('deadlock-breakpoints-v1')))
  const expected = timeline(stored, data)
  await expect(page.getByTestId('souls-earned')).toHaveText(expected.final.souls.toLocaleString())
  await page.reload()
  await expect(page.locator('.dl-purchase-row').first()).toContainText('Extended Magazine')
  await page.locator('.dl-checkpoint').first().click()
  await expect(page.getByTestId('souls-earned')).toHaveText('200')
})

test('keyboard dragging aligns to an upcoming ability spike and cancels without changing the build', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  const p = editAbilityOrder({ ...newPlan(data), steps: [buy('upgrade_improved_spirit')] }, [0, 0, 0, 0])
  await loadSavedPlan(page, p)
  const handle = page.locator('[data-dl-move="0"]')
  await handle.focus()
  await page.keyboard.press('Space')
  await expect(page.locator('.dl-is-dragging')).toBeVisible()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('souls-earned')).toHaveText('6,000')
  await expect(page.locator('.dl-timing-pin')).toContainText('6,000')
  await expect(handle).toBeFocused()
  const before = await page.evaluate(() => localStorage.getItem('deadlock-breakpoints-v1'))
  await page.keyboard.press('Space')
  await page.keyboard.press('Home')
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => localStorage.getItem('deadlock-breakpoints-v1'))).toBe(before)
  await expect(page.locator('.dl-is-dragging')).toHaveCount(0)
})

test('timeline moves remove old purchase delays, keep saving targets and clamp to affordability', () => {
  const p = { ...newPlan(data), steps: [{ ...buy('upgrade_improved_spirit'), atSouls: 6000 }, buy('upgrade_clip_size'), wait(8000)] }
  const reordered = moveTimelineStep(p, 0, 2)
  expect(reordered.steps.map(s => s.kind === 'wait' ? 'wait' : s.item)).toEqual(['upgrade_clip_size', 'upgrade_improved_spirit', 'wait'])
  expect(reordered.steps[1].atSouls).toBe(0)
  expect(timeline(reordered, data).rows[1].souls).toBe(1000)
  expect(moveTimelineStep(p, 2, 0).steps[0].atSouls).toBe(8000)
  const aligned = moveTimelineStep(p, 0, 0, 2000)
  expect(aligned.steps[0].atSouls).toBe(2000)
  expect(timeline(aligned, data).rows[0].souls).toBe(2000)
  expect(timeline(moveTimelineStep({ ...p, openingWallet: 0 }, 0, 0, 200), data).rows[0].souls).toBe(800)
  expect(p.steps[0].atSouls).toBe(6000)
})


test('touch handles reorder purchases on a phone without changing skill priorities', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 })
  await page.goto('/#/tools/deadlock')
  const p = editAbilityOrder({ ...newPlan(data), steps: [buy('upgrade_improved_spirit'), buy('upgrade_clip_size'), buy('upgrade_health')] }, [0, 1, 2, 3, 0])
  await loadSavedPlan(page, p)
  await page.getByRole('button', { name: /Ability & purchase plan/ }).click()
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  const handle = page.locator('[data-dl-move="0"]')
  await handle.scrollIntoViewIfNeeded()
  const start = await handle.boundingBox()
  const x = start.x + start.width / 2, y = start.y + start.height / 2
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 12, y, id: 1 }] })
  await expect(page.locator('.dl-is-dragging')).toBeVisible()
  const target = page.locator('.dl-drop-gap[data-dl-drop="2:"]')
  await target.scrollIntoViewIfNeeded()
  const end = await target.boundingBox()
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: end.x + end.width / 2, y: end.y + end.height / 2, id: 1 }] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.locator('.dl-purchase-row').first()).toContainText('Extended Magazine')
  await expect(page.locator('.dl-purchase-row').nth(1)).toContainText('Extra Spirit')
  await expect(page.locator('.dl-is-dragging')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Undo from Napalm tier 1, point 2/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await session.detach()
})


test('soul preview interpolates farming and includes only reached purchases, refunds and recipes', () => {
  const child = data.items.find(i => i.key === 'upgrade_improved_spirit')
  const parent = data.items.find(i => i.components.includes(child.key))
  const p = editAbilityOrder({ ...newPlan(data), steps: [buy(child.key), buy(parent.key), { kind: 'sell', item: parent.key, atSouls: 0 }, buy('upgrade_health'), wait(6000)] }, [0, 1, 2, 3, 0, 0])
  const t = timeline(p, data)
  const before = previewAtSouls(p, data, 199, t)
  expect(before.owned).toEqual([])
  expect(before.wallet).toBe(799)
  expect(before.skills.ranks[0]).toBe(0)
  const first = previewAtSouls(p, data, 200, t)
  expect(first.owned).toEqual([child.key])
  expect(first.wallet).toBe(0)
  expect(first.skills.ranks[0]).toBe(1)
  const farming = previewAtSouls(p, data, 499, t)
  expect(farming.owned).toEqual([child.key])
  expect(farming.wallet).toBe(299)
  const upgradeAt = t.rows[1].souls
  const after = previewAtSouls(p, data, upgradeAt, t)
  expect(after.owned).toEqual(t.rows.filter(row => row.souls <= upgradeAt).at(-1).owned)
  expect(after.investment.spirit.amount).toBe(0)
  expect(after.souls).toBe(upgradeAt)
  expect(previewAtSouls(p, data, 1_000_000, t)).toEqual(previewAtSouls(p, data, 6000, t))
  expect(heroStats(hero, before, data).spirit).toBeLessThan(heroStats(hero, first, data).spirit)
})

test('soul slider previews cumulative stats and follows additions only while at the end', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  const slider = page.getByRole('slider', { name: 'Souls earned preview' })
  await expect(slider).toHaveValue('0')
  await expect(slider).toBeDisabled()
  await page.getByRole('searchbox').fill('Extra Spirit')
  await page.getByRole('button', { name: 'Buy Extra Spirit', exact: true }).click()
  await expect(slider).toHaveAttribute('max', '200')
  await expect(slider).toHaveValue('200')
  const spiritWithItem = await page.getByTestId('preview-spirit').textContent()
  await scrubSlider(slider, 199)
  await expect(page.getByTestId('souls-earned')).toHaveText('199')
  await expect(page.locator('.dl-inventory')).toContainText('No items owned yet')
  expect(Number((await page.getByTestId('preview-spirit').textContent()).replaceAll(',', ''))).toBeLessThan(Number(spiritWithItem))
  await page.getByRole('searchbox').fill('Extended Magazine')
  await page.getByRole('button', { name: 'Buy Extended Magazine', exact: true }).click()
  await expect(slider).toHaveAttribute('max', '1000')
  await expect(slider).toHaveValue('199')
  await scrubSlider(slider, 200)
  await expect(page.locator('.dl-inventory')).toContainText('Extra Spirit')
  await expect(page.locator('.dl-inventory')).not.toContainText('Extended Magazine')
  await slider.focus()
  await page.keyboard.press('End')
  await expect(slider).toHaveValue('1000')
  await page.getByRole('searchbox').fill('Extra Health')
  await page.getByRole('button', { name: 'Buy Extra Health', exact: true }).click()
  await expect(slider).toHaveValue('1800')
  await expect(slider).toHaveAttribute('max', '1800')
  await scrubSlider(slider, 1700)
  await page.getByRole('button', { name: 'Remove step 3' }).click()
  await expect(slider).toHaveValue('1000')
  await page.getByRole('button', { name: 'Buy Extra Health', exact: true }).click()
  await expect(slider).toHaveValue('1800')
  await page.reload()
  await expect(slider).toHaveValue('1800')
})

for (const width of [320, 768, 1440]) test(`shop has five compact cards per row in each tier at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 })
  await page.goto('/#/tools/deadlock')
  await expect(page.locator('.dl-shop-tier')).toHaveCount(4)
  for (const section of await page.locator('.dl-shop-tier').all()) {
    const columns = await section.locator('.dl-shop-grid').evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)
    expect(columns).toBe(5)
    const iconWidth = await section.locator('.dl-item-art').first().evaluate(node => node.getBoundingClientRect().width)
    expect(iconWidth).toBeLessThanOrEqual(width <= 620 ? 40 : 48)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
})


test('hero totals stay in the top card and detailed stats open there; bottom contains settings', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  await expect(page.locator('.dl-status').getByTestId('preview-health')).toBeVisible()
  await expect(page.locator('.dl-build-settings')).toContainText('Build settings')
  await expect(page.locator('.dl-build-settings .dl-inventory')).toHaveCount(0)
  const opener = page.getByRole('button', { name: 'Stats & inventory ↗', exact: true })
  await opener.click()
  const dialog = page.getByRole('dialog', { name: 'Infernus stats and inventory' })
  await expect(dialog).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close hero details' })).toBeFocused()
  await expect(dialog).toContainText('Per stat boon')
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(opener).toBeFocused()
})

test('shop and timeline share their height and scroll together in normal document flow', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#/tools/deadlock')
  await expect(page.locator('.dl-shop-tier')).toHaveCount(4)
  const first = await page.locator('.dl-shop').boundingBox()
  const timelineBox = await page.locator('.dl-build').boundingBox()
  expect(Math.abs(first.height - timelineBox.height)).toBeLessThan(1)
  expect(first.y).toBe(timelineBox.y)
  expect(await page.locator('.dl-shop').evaluate(node => getComputedStyle(node).position)).toBe('static')
  await page.evaluate(() => window.scrollBy(0, 300))
  const second = await page.locator('.dl-shop').boundingBox()
  expect(first.y - second.y).toBe(300)
})


test('egg pop derives timed income, consumes investment and distinguishes its base value from new income', () => {
  expect(eggEconomy(data)).toEqual({ base: 400, perMinute: 80, tick: 3, perBuff: 80 })
  const p = editAbilityOrder({ ...newPlan(data), farmSoulsPerMinute: 1000, steps: [buy(eggKey), { ...emptyEggPop(), minHoldSeconds: 300 }, buy('upgrade_clip_size')] }, [0, 0, 0, 0])
  const t = timeline(p, data)
  expect(t.rows[0].souls).toBe(200)
  expect(t.rows[0].investment.spirit.amount).toBe(800)
  expect(t.rows[1].trigger.souls).toBe(5200)
  expect(t.rows[1].hatch).toEqual({ heldSeconds: 300, farmedSouls: 5000, accrued: 400, payout: 800, xp: 400, buffs: 5 })
  expect(t.rows[1].souls).toBe(5600)
  expect(t.rows[1].wallet).toBe(5800)
  expect(t.rows[1].investment.spirit.amount).toBe(0)
  expect(t.rows[1].owned).toEqual([])
  expect(t.rows[1].skills.spent).toBe(3)
  expect(t.rows[2].souls).toBe(5600)
  expect(t.rows[2].wallet).toBe(5000)
  expect(t.rows[2].investment.weapon.amount).toBe(800)
  const full = timeline({ ...p, steps: [buy(eggKey), { ...emptyEggPop(), minHoldSeconds: 300, includeBaseXp: true }] }, data).final
  expect(full.souls).toBe(6000)
  expect(full.wallet).toBe(5800)
  expect(full.skills.spent).toBe(8)
  expect(full.elapsedSeconds).toBeCloseTo(312)
})

test('egg age follows placement and farm rate, minimum holds farm honestly, ticks and rebuying remain independent', () => {
  const p = { ...newPlan(data), farmSoulsPerMinute: 1000, steps: [buy(eggKey), buy('upgrade_clip_size'), buy('upgrade_improved_spirit'), emptyEggPop()] }
  const last = timeline(p, data).rows[3]
  expect(last.hatch.heldSeconds).toBeCloseTo(96)
  expect(last.hatch.farmedSouls).toBe(1600)
  expect(last.hatch.accrued).toBe(128)
  expect(last.souls).toBe(1928)
  const slower = timeline({ ...p, farmSoulsPerMinute: 500 }, data).rows[3]
  expect(slower.hatch.heldSeconds).toBeCloseTo(192)
  expect(slower.hatch.accrued).toBe(256)
  const earlier = timeline(moveTimelineStep(p, 3, 1), data)
  expect(earlier.rows[1].hatch.payout).toBe(400)
  expect(earlier.rows[1].hatch.xp).toBe(0)
  expect(earlier.final.souls).toBe(1400)
  const invalid = timeline(moveTimelineStep(p, 3, 0), data)
  expect(invalid.rows[0].error).toContain('No Golden Goose Egg')
  expect(invalid.rows[0].souls).toBe(0)
  const twice = timeline({ ...p, steps: [buy(eggKey), emptyEggPop(), emptyEggPop(), buy(eggKey), { ...emptyEggPop(), minHoldSeconds: 3 }] }, data)
  expect(twice.rows[2].error).toContain('No Golden Goose Egg')
  expect(twice.rows[4].hatch.accrued).toBe(4)
  expect(twice.rows[4].hatch.farmedSouls).toBe(50)
  const tick = timeline({ ...p, steps: [buy(eggKey), { ...emptyEggPop(), minHoldSeconds: 2 }] }, data).final
  expect(tick.hatch.accrued).toBe(0)
})

test('egg slider previews atomic payouts without phantom farming, and saved hatch settings validate', () => {
  const p = { ...newPlan(data), farmSoulsPerMinute: 1000, steps: [buy(eggKey), { ...emptyEggPop(), minHoldSeconds: 300 }, buy('upgrade_clip_size')] }
  const before = previewAtSouls(p, data, 5199)
  expect(before.owned).toEqual([eggKey])
  expect(before.wallet).toBe(4999)
  const inside = previewAtSouls(p, data, 5400)
  expect(inside.souls).toBe(5200)
  expect(inside.owned).toEqual([eggKey])
  expect(inside.wallet).toBe(5000)
  expect(inside.elapsedSeconds).toBeCloseTo(312)
  const after = previewAtSouls(p, data, 5600)
  expect(after.owned).toEqual(['upgrade_clip_size'])
  expect(after.wallet).toBe(5000)
  expect(after.elapsedSeconds).toBeCloseTo(312)
  expect(parsePlan(p, data)).toEqual(p)
  for (const bad of [0, Infinity, -1, 10001]) expect(() => parsePlan({ ...p, farmSoulsPerMinute: bad }, data)).toThrow()
  for (const bad of [-1, Infinity, 1.5, 7201]) expect(() => parsePlan({ ...p, steps: [{ ...emptyEggPop(), minHoldSeconds: bad }] }, data)).toThrow()
  expect(() => parsePlan({ ...p, steps: [{ ...emptyEggPop(), includeBaseXp: 'yes' }] }, data)).toThrow()
  expect(parsePlan({ ...p, steps: [{ kind: 'sell', item: eggKey, atSouls: 2000 }] }, data).steps).toEqual([{ ...emptyEggPop(), atSouls: 2000 }])
})

test('egg pop shows held time and expected farming, removes investment, drags and persists', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  await page.getByRole('searchbox').fill('Golden Goose Egg')
  await page.getByRole('button', { name: 'Buy Golden Goose Egg', exact: true }).click()
  await page.getByRole('button', { name: 'Plan Napalm unlock', exact: true }).click()
  await page.getByRole('button', { name: 'Plan Napalm tier 1', exact: true }).click()
  await page.getByRole('button', { name: /Plan egg pop/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Configure egg pop', exact: true })
  await expect(dialog).toBeVisible()
  await expect(page.getByLabel('Minimum egg hold minutes', { exact: true })).toBeFocused()
  await expect(page.getByLabel('Minimum egg hold minutes', { exact: true })).toHaveValue('10')
  await expect(dialog).toContainText('New pops default to a 1,200-soul payout')
  await expect(dialog).toContainText('10:00')
  await page.getByLabel('Minimum egg hold minutes', { exact: true }).fill('5')
  await expect(dialog).toContainText('5,000 souls')
  await expect(dialog).toContainText('5:00')
  await page.getByRole('button', { name: 'Add egg pop', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  const pop = page.locator('.dl-purchase-row').filter({ has: page.getByText('Egg pop', { exact: true }) })
  await expect(pop).toContainText('Held 5:00 · expects 5,000 souls farmed')
  await expect(pop).toContainText('+800 souls · 400 toward levels')
  await expect(page.getByTestId('souls-earned')).toHaveText('5,600')
  await expect(page.locator('.dl-investment-row.dl-spirit')).toContainText('0 invested')
  await page.getByRole('searchbox').fill('Extended Magazine')
  await page.getByRole('button', { name: 'Buy Extended Magazine', exact: true }).click()
  await dragPurchase(page, 1, page.locator('.dl-drop-gap[data-dl-drop="3:"]'))
  await expect(page.locator('.dl-purchase-row').last()).toContainText('Egg pop')
  await page.getByRole('button', { name: 'Configure egg pop, step 3', exact: true }).click()
  await expect(page.getByLabel('Minimum egg hold minutes', { exact: true })).toHaveValue('5')
  await page.getByLabel('Minimum egg hold minutes', { exact: true }).fill('0')
  await page.getByRole('button', { name: 'Save egg pop', exact: true }).click()
  await expect(pop).toContainText('Held 0:48 · expects 800 souls farmed')
  await expect(pop).toContainText('+464 souls · 64 toward levels')
  await page.getByLabel('Estimated farm souls per minute').fill('500')
  await expect(pop).toContainText('Held 1:36 · expects 800 souls farmed')
  await expect(pop).toContainText('+528 souls · 128 toward levels')
  await page.reload()
  await expect(pop).toContainText('Held 1:36 · expects 800 souls farmed')
  await expect(page.getByLabel('Estimated farm souls per minute')).toHaveValue('500')
  await page.getByRole('button', { name: 'Configure egg pop, step 3', exact: true }).click()
  await page.getByText('Level accounting · base value unverified', { exact: true }).click()
  await page.getByRole('checkbox', { name: 'Also count the initial 400 toward levels', exact: true }).check()
  await page.getByRole('button', { name: 'Save egg pop', exact: true }).click()
  await expect(pop).toContainText('+528 souls · 528 toward levels')
  await dragPurchase(page, 2, page.locator('.dl-drop-gap[data-dl-drop="0:"]'))
  await expect(page.locator('.dl-purchase-row').first()).toContainText('No Golden Goose Egg is held here')
})

test('Trophy Collector explains progression income without inventing stacks or instant souls', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  await page.getByRole('searchbox').fill('Trophy Collector')
  await page.getByRole('button', { name: 'Details for Trophy Collector', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('income also advances levels (16 souls/min per stack)')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Buy Trophy Collector', exact: true }).click()
  await expect(page.getByTestId('souls-earned')).toHaveText('1,000')
  await expect(page.locator('.dl-build .dl-income-note')).toContainText('No kills or stacks are assumed')
})

test('egg payout applies ability milestones after the pop and keeps the cumulative slider atomic', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  const p = editAbilityOrder({ ...newPlan(data), steps: [buy(eggKey), { ...emptyEggPop(), minHoldSeconds: 324 }, buy('upgrade_clip_size')] }, [0, 0, 0, 0])
  await loadSavedPlan(page, p)
  await expect(page.locator('.dl-purchase-row')).toHaveCount(3)
  const order = await page.locator('.dl-timeline > li[data-event-souls]').evaluateAll(nodes => nodes.map(node => ({ souls: Number(node.dataset.eventSouls), text: node.textContent })))
  const pop = order.findIndex(node => node.text.includes('Egg pop'))
  const tier3 = order.findIndex(node => node.text.includes('Napalm') && node.text.includes('T3'))
  const clip = order.findIndex(node => node.text.includes('Extended Magazine'))
  expect(pop).toBeGreaterThan(-1)
  expect(tier3).toBeGreaterThan(pop)
  expect(clip).toBeGreaterThan(tier3)
  expect(order[tier3].souls).toBe(6032)
  const slider = page.getByRole('slider', { name: 'Souls earned preview' })
  await scrubSlider(slider, 5800)
  await expect(page.getByTestId('souls-earned')).toHaveText('5,600')
  await expect(page.locator('.dl-investment-row.dl-spirit')).toContainText('800 invested')
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('souls-earned')).toHaveText('6,032')
  await expect(page.locator('.dl-investment-row.dl-spirit')).toContainText('0 invested')
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('souls-earned')).toHaveText('5,600')
})

test('egg configuration stays usable on a narrow phone and Escape restores its trigger', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/#/tools/deadlock')
  await loadSavedPlan(page, { ...newPlan(data), steps: [buy(eggKey), { ...emptyEggPop(), minHoldSeconds: 300 }] })
  await page.getByRole('button', { name: /Ability & purchase plan/ }).click()
  const trigger = page.getByRole('button', { name: 'Configure egg pop, step 2', exact: true })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Configure egg pop', exact: true })
  await expect(dialog).toContainText('5,000 souls')
  await expect(dialog).toContainText('5:00')
  expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true)
  await page.getByRole('button', { name: 'Save egg pop', exact: true }).scrollIntoViewIfNeeded()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('new egg pops target 1200 using current growth and complete ticks without changing saved holds', () => {
  const pop = newEggPop(data)
  expect(pop.minHoldSeconds).toBe(600)
  const plan = { ...newPlan(data), steps: [buy(eggKey), pop] }
  const row = timeline(plan, data).rows[1]
  expect(row.hatch).toMatchObject({ heldSeconds: 600, farmedSouls: 10000, payout: 1200, xp: 800, buffs: 10 })
  const changed = structuredClone(data)
  changed.items.find(item => item.key === eggKey).properties.BonusGoldPerMinute.value = 90
  expect(newEggPop(changed).minHoldSeconds).toBe(534)
  expect(timeline({ ...plan, steps: [buy(eggKey), newEggPop(changed)] }, changed).rows[1].hatch.payout).toBe(1201)
  changed.items.find(item => item.key === eggKey).properties.StartingGold.value = 300
  expect(newEggPop(changed).minHoldSeconds).toBe(600)
  const saved = { ...plan, steps: [buy(eggKey), { ...emptyEggPop(), minHoldSeconds: 300 }] }
  expect(parsePlan(saved, data).steps[1].minHoldSeconds).toBe(300)
  expect(parsePlan({ ...plan, steps: [{ kind: 'sell', item: eggKey, atSouls: 0 }] }, data).steps[0].minHoldSeconds).toBe(0)
})

test('build settings allow clearing and retyping without saving invalid or forced values', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  const rate = page.getByLabel('Estimated farm souls per minute')
  await rate.focus()
  await rate.press('ControlOrMeta+A')
  await rate.press('Backspace')
  await expect(rate).toHaveValue('')
  await rate.pressSequentially('750')
  await expect(rate).toHaveValue('750')
  await rate.fill('10001')
  await expect(rate).toHaveAttribute('aria-invalid', 'true')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('deadlock-breakpoints-v1')).farmSoulsPerMinute)).toBe(750)
  await rate.press('Tab')
  await expect(rate).toHaveValue('750')
  const wallet = page.getByLabel('Opening wallet', { exact: true })
  await wallet.fill('')
  await expect(wallet).toHaveValue('')
  await wallet.pressSequentially('200')
  await expect(wallet).toHaveValue('200')
  await page.reload()
  await expect(rate).toHaveValue('750')
  await expect(wallet).toHaveValue('200')
})

test('editing or resetting a build cancels an active keyboard move without stale-row crashes', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/#/tools/deadlock')
  await loadSavedPlan(page, { ...newPlan(data), steps: [buy('upgrade_improved_spirit'), buy('upgrade_clip_size')] })
  await page.getByRole('button', { name: 'Move Extended Magazine, step 2', exact: true }).focus()
  await page.keyboard.press('Space')
  await expect(page.locator('.dl-is-dragging')).toBeVisible()
  await page.getByRole('button', { name: 'Remove step 2', exact: true }).click()
  await expect(page.locator('.dl-is-dragging')).toHaveCount(0)
  await page.getByRole('button', { name: 'Move Extra Spirit, step 1', exact: true }).focus()
  await page.keyboard.press('Space')
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(page.locator('.dl-is-dragging')).toHaveCount(0)
  await page.getByRole('searchbox').fill('Extended Magazine')
  await page.getByRole('button', { name: 'Buy Extended Magazine', exact: true }).click()
  await page.getByRole('button', { name: 'Move Extended Magazine, step 1', exact: true }).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await expect(page.locator('.dl-purchase-row')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('dropping a purchase back in its original place preserves its deliberate timing', async ({ page }) => {
  const plan = { ...newPlan(data), steps: [{ ...buy('upgrade_improved_spirit'), atSouls: 6000 }, buy('upgrade_clip_size')] }
  expect(moveTimelineStep(plan, 0, 0)).toBe(plan)
  expect(moveTimelineStep(plan, 0, 1)).toBe(plan)
  expect(moveTimelineStep(plan, 0, 1, 2000).steps[0].atSouls).toBe(2000)
  await page.goto('/#/tools/deadlock')
  await loadSavedPlan(page, plan)
  const handle = page.getByRole('button', { name: 'Move Extra Spirit, step 1', exact: true })
  await handle.focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('Enter')
  await expect(page.locator('.dl-purchase-row').first()).toContainText('6,000')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('deadlock-breakpoints-v1')).steps[0].atSouls)).toBe(6000)
})

test('egg hold settings accept fractional minutes and source-derived second values', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  await loadSavedPlan(page, { ...newPlan(data), steps: [buy(eggKey), { ...emptyEggPop(), minHoldSeconds: 3 }] })
  await page.getByRole('button', { name: 'Configure egg pop, step 2', exact: true }).click()
  await expect(page.getByLabel('Minimum egg hold minutes', { exact: true })).toHaveValue('0.05')
  await page.getByRole('button', { name: 'Save egg pop', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Configure egg pop', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Configure egg pop, step 2', exact: true }).click()
  await page.getByLabel('Minimum egg hold minutes', { exact: true }).fill('5.25')
  await page.getByRole('button', { name: 'Save egg pop', exact: true }).click()
  await expect(page.locator('.dl-egg-expectation')).toHaveText('Held 5:15 · expects 5,250 souls farmed')
  await expect(page.locator('.dl-purchase-row').last()).toContainText('+820 souls · 420 toward levels')
})

test('storage failure keeps the planner usable and reports that the build is not saved', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('Storage unavailable', 'QuotaExceededError') } })
  await page.goto('/#/tools/deadlock')
  await page.getByRole('searchbox').fill('Extra Spirit')
  await page.getByRole('button', { name: 'Buy Extra Spirit', exact: true }).click()
  await expect(page.getByTestId('souls-earned')).toHaveText('200')
  await expect(page.getByText('Browser saving unavailable', { exact: true })).toBeVisible()
  await expect(page.getByText('● Saved locally', { exact: true })).toHaveCount(0)
})

test('the reviewed roster exposes new heroes and baseline healing before Heal Amp', () => {
  expect(data.heroes.map(h => h.name)).toEqual(expect.arrayContaining(['Deadman Danny', 'Nurse Harrow', 'Violet']))
  const rake = data.heroes.find(h => h.key === 'hero_vampirebat').abilities.find(a => a.name === 'Rake')
  const sourceHeal = rake.properties.RakeHealPerKill
  expect(abilityValues(rake, 0, { ETechPower: 50 }).find(p => p.key === 'RakeHealPerKill')).toMatchObject({
    supported: true, computed: sourceHeal.value + 50 * sourceHeal.scale.m_flStatScale, stat: 'ETechPower',
  })
  const venator = data.heroes.find(h => h.key === 'hero_priest')
  const grenade = venator.abilities.find(a => a.name === 'Consecrating Grenade')
  expect(abilityValues(grenade, 0, { ETechPower: 50, ELevelUpBoons: 5 }).find(p => p.key === 'DPS')).toMatchObject({
    supported: false, computed: null,
  })
})

test('Graves uses normal summon health scaling even with a Street Brawl override', () => {
  const ability = data.heroes.find(h => h.key === 'hero_necro').abilities.find(a => a.properties.SummonHealth)
  const prop = ability.properties.SummonHealth
  const values = abilityValues(ability, 0, { ELevelUpBoons: 5 })
  expect(values.find(p => p.key === 'SummonHealth')).toMatchObject({
    supported: true, coefficient: prop.scale.m_flStatScale, computed: prop.value + 5 * prop.scale.m_flStatScale,
  })
})

test('disabled Deadlock scaling stays off when upgrades change the coefficient', () => {
  const property = { value: 25, raw: '25', scale: { _class: 'scale_function_tech_damage', m_flStatScale: 0.3, m_bFunctionDisabled: true } }
  const ability = { properties: { Heal: property }, upgrades: [[
    { property: 'Heal', type: 'EAddToScale', stat: 'ETechPower', value: 0.2 },
    { property: 'Heal', type: 'EAddToBase', stat: '', value: 5 },
  ]] }
  expect(abilityValues(ability, 1, { ETechPower: 50 })[0]).toMatchObject({ supported: true, computed: 30, coefficient: 0 })
  property.scale.m_bFunctionDisabled = false
  expect(abilityValues(ability, 1, { ETechPower: 50 })[0]).toMatchObject({ supported: true, computed: 55, coefficient: 0.5 })
})

test('Stalker’s Mark displays current health per second through tier and Spirit scaling', () => {
  const mark = data.heroes.flatMap(hero => hero.abilities).find(a => a.key === 'drifter_shadow_mark')
  const bleed = tier => abilityValues(mark, tier, { ETechPower: 100 }).find(p => p.key === 'DotHealthPercent')
  expect(bleed(0)).toMatchObject({ label: 'Current Health per second', unit: '%', computed: 3.5 })
  expect(bleed(3).computed).toBeCloseTo(5)
  expect(mark.upgrades[2].find(u => u.property === 'DotHealthPercent').label).toBe(bleed(0).label)
})
