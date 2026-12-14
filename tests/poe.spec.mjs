import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
})

test('one illustrated campaign supports vertical scrolling and act jumps', async ({ page }) => {
  await page.goto('/')
  await page.locator('.orbit-card--poe2').click()
  await expect(page).toHaveURL(/#\/tools\/poe2$/)
  await expect(page.getByText('Patch 1.0.0', { exact: true })).toBeVisible()
  await expect(page.locator('.poe-warning')).toContainText('Layouts vary')
  await expect(page.locator('.poe-act')).toHaveCount(6)
  const atlas = page.locator('.poe-atlas > img')
  await expect(atlas).toHaveAttribute('src', '/images/poe2-atlas.svg')
  await expect(atlas).toHaveJSProperty('naturalWidth', 2400)
  await expect(atlas).toHaveJSProperty('naturalHeight', 6546)
  const acts = page.locator('.poe-acts button')
  await page.mouse.move(3, 400)
  await page.mouse.wheel(0, 560)
  await expect(acts.nth(1)).toHaveAttribute('aria-current', 'step')
  for (let i = 5; i >= 0; i--) {
    await acts.nth(i).click()
    await expect(acts.nth(i)).toHaveAttribute('aria-current', 'step')
    await expect(page.locator('.poe-map').nth(i)).toBeInViewport({ ratio: 1 })
  }
})

test('hover, pin, keyboard, source links and quest locks', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  const acts = page.locator('.poe-acts button')
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: 'Unlock Grim Tangle' }).press('Enter')
  await expect(dialog).toContainText('Renly')
  await expect(dialog).toContainText('Tree of Souls')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await acts.nth(1).click()
  await expect(page.locator('.poe-hint').nth(1)).toContainText('Mawdun Quarry → Mawdun Mine')
  await expect(page.locator('.poe-hint').nth(1)).toContainText('↩ Ardura Caravan')
  await page.getByRole('button', { name: 'Unlock Mawdun Quarry' }).click()
  await expect(dialog).toContainText('Asala')
  await page.getByRole('button', { name: 'Close details' }).click()
  await expect(dialog).toHaveCount(0)
  await acts.nth(4).click()
  const crypt = page.getByRole('button', { name: /3. Blighted Crypt/ })
  await crypt.hover()
  await expect(page.getByRole('tooltip')).toContainText('Hallowed Tombs')
  await page.mouse.move(1, 1)
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await crypt.click()
  await page.mouse.move(1, 1)
  await expect(dialog.getByRole('link')).toHaveAttribute('href', 'https://poe2db.tw/us/The_Blighted')
  await page.mouse.click(1, 1)
  await expect(dialog).toHaveCount(0)
  await crypt.press('Space')
  await dialog.getByText('Mark done').click()
  await page.reload()
  await expect(crypt).toHaveAttribute('aria-pressed', 'true')
  page.once('dialog', d => d.accept())
  await page.getByRole('button', { name: 'Reset all' }).click()
  await expect(crypt).toHaveAttribute('aria-pressed', 'false')
})

test('right click toggles progress, advances to the next act and resumes', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  const next = page.locator('.poe-act').first().locator('.poe-pin[aria-current]')
  const first = page.getByRole('button', { name: /1. Clearfell,/ })
  await first.click({ button: 'right' })
  await expect(next).toContainText('Hunting Grounds')
  await first.click({ button: 'right' })
  for (let i = 1; i <= 6; i++) {
    await expect(next).toHaveAttribute('aria-label', new RegExp('^' + i + '[.]'))
    await next.click({ button: 'right' })
  }
  await expect(next).toHaveCount(0)
  await expect(page.locator('.poe-acts [aria-current]')).toContainText('Act 2')
  await page.reload()
  await expect(page.locator('.poe-acts [aria-current]')).toContainText('Act 2')
  await expect(page.locator('.poe-progress')).toContainText('6 / 36')
  await expect(page.locator('.poe-map').nth(1)).toBeInViewport({ ratio: 1 })
})

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 } })
  test('phone can tap, fit and pan all acts with storage blocked', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw Error() } }))
    await page.goto('/#/tools/poe2')
    await page.locator('.poe-pin[aria-current]').first().tap()
    await page.getByRole('button', { name: 'Mark done' }).tap()
    await expect(page.getByText(/Storage unavailable/)).toBeVisible()
    const view = page.locator('.poe-scroll')
    for (const [i, button] of (await page.locator('.poe-acts button').all()).entries()) {
      await button.tap()
      await page.getByRole('button', { name: 'Fit map' }).tap()
      expect(await view.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
      await expect(button).toHaveAttribute('aria-current', 'step')
      await page.getByRole('button', { name: 'Enlarge' }).tap()
      expect(await view.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true)
      await expect(button).toHaveAttribute('aria-current', 'step')
      await expect(page.locator('.poe-pin[aria-current]').nth(i)).toBeInViewport({ ratio: 1 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    }
  })
})

test('all labels, arrows and popups fit a laptop screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/#/tools/poe2')
  for (const [i, count] of [14, 19, 17, 17, 18, 8].entries()) {
    await page.locator('.poe-acts button').nth(i).click()
    const section = page.locator('.poe-act').nth(i)
    await expect(section.locator('.poe-pin')).toHaveCount([6, 8, 8, 8, 4, 2][i])
    await expect(section.locator('.poe-start')).toHaveCount(1)
    await expect(section.locator('.poe-town')).toContainText('TOWN')
    await expect(section.locator('.poe-region').first()).toBeVisible()
    await expect(section.locator('.poe-map > g[stroke]')).toHaveCount(count)
    await expect(section.locator('.poe-leg').first()).toBeVisible()
    const clipped = await section.locator('.poe-box').evaluateAll(boxes => boxes.filter(box => {
      const rect = box.getBoundingClientRect()
      return rect.left < 0 || rect.right > innerWidth || rect.top < 0 || rect.bottom > innerHeight ||
        [...box.parentElement.querySelectorAll('text')].some(label => {
          const text = label.getBoundingClientRect()
          return text.left < rect.left || text.right > rect.right
        })
    }).map(box => box.parentElement.textContent))
    expect(clipped).toEqual([])
    const problems = await section.locator('.poe-map').evaluate(svg => {
      const rects = [...svg.querySelectorAll('.poe-box')].map(el => el.getBoundingClientRect())
      const issues = []
      for (const [i, a] of rects.entries()) {
        if (rects.slice(i + 1).some(b => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)) issues.push('overlap')
      }
      for (const path of svg.querySelectorAll(':scope > g[stroke] > path:first-child')) {
        const matrix = path.getScreenCTM()
        const length = path.getTotalLength()
        if (length < 12) issues.push('short arrow')
        for (let d = 2; d < length; d += 2) {
          const { x, y } = path.getPointAtLength(d).matrixTransform(matrix)
          if (rects.some(r => x > r.left && x < r.right && y > r.top && y < r.bottom)) issues.push('blocked arrow')
        }
      }
      return issues
    })
    expect(problems, 'act ' + (i + 1)).toEqual([])
    for (const pin of await section.locator('.poe-pin').all()) {
      await expect(pin.locator('.poe-target')).toHaveText(/\S/)
      await expect(pin.locator('.poe-prize')).toHaveText(/\S/)
      await pin.click()
      await expect(section.locator('.poe-leg').first()).toBeVisible()
      await expect(page.getByRole('dialog')).toBeInViewport({ ratio: 1 })
      await page.keyboard.press('Escape')
    }
    for (const gate of await section.locator('.poe-gate').all()) {
      await gate.click()
      await expect(page.getByRole('dialog')).toContainText('Route requirement')
      await expect(page.getByRole('dialog')).toBeInViewport({ ratio: 1 })
      await page.keyboard.press('Escape')
    }
  }
})

test('ascendancy timing separates access from recommendations and supports early clears', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  await expect(page.locator('.poe-ascendancy')).toHaveCount(2)
  const acts = page.locator('.poe-acts button')
  const sections = page.locator('.poe-act')
  await acts.nth(1).click()
  const desert = sections.nth(1)
  const sekhemas = desert.locator('.poe-ascendancy')
  await expect(sekhemas).toContainText('Balbala → Zarka')
  await expect(sekhemas).toContainText('Suggested after Keth')
  const next = desert.locator('.poe-pin[aria-current]')
  await next.click({ button: 'right' })
  await expect(next).toContainText('Keth')
  await sekhemas.click({ button: 'right' })
  await expect(next).toContainText('Keth')
  await next.click({ button: 'right' })
  await expect(next).toContainText('Bone Pits')
  await acts.nth(2).click()
  const jungle = sections.nth(2)
  const chaos = jungle.locator('.poe-ascendancy')
  await expect(chaos).toContainText('Xyclucian’s key')
  await expect(chaos).toContainText('Suggested after Azak Bog')
  const step = jungle.locator('.poe-pin[aria-current]')
  for (const place of ['Jungle Ruins', 'Venom Crypts', 'Chimeral Wetlands', 'Blackjaw', 'Azak Bog']) {
    await expect(step).toContainText(place)
    await step.click({ button: 'right' })
  }
  await expect(step).toContainText('Temple of Chaos')
  await step.click()
  await expect(page.getByRole('dialog')).toContainText('30 Spirit')
  await expect(jungle.locator('.poe-hint')).toContainText('Chimeral Wetlands → Temple of Chaos')
})

test('MSQ flags distinguish required encounters from optional rewards and stay visible after completion', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  await expect(page.locator('.poe-legend')).toContainText('MSQ objective')
  await expect(page.locator('.poe-msq')).toHaveCount(3)
  for (const [act, name, objective, detail] of [
    [3, 'Chimeral Wetlands', 'Defeat Xyclucian', 'optional Trial of Chaos'],
    [6, 'Oriana’s Dream', 'Defeat Oriana', 'Book of Specialisation'],
    [6, 'Ziggurat Refuge', 'Speak to Doryani', 'Book of Specialisation'],
  ]) {
    await page.locator('.poe-acts button').nth(act - 1).click()
    const pin = page.getByRole('button', { name: new RegExp(name + '.*MSQ') })
    await expect(pin.locator('.poe-msq')).toBeVisible()
    if (act === 3) await expect(pin.locator('.poe-prize')).toContainText('optional')
    await pin.hover()
    await expect(page.getByRole('tooltip')).toContainText('Main quest · ' + objective)
    await pin.click()
    await expect(page.getByRole('dialog')).toContainText(detail)
    await page.getByRole('button', { name: 'Mark done' }).click()
    await expect(pin.locator('.poe-msq')).toBeVisible()
  }
})

test('Ange follows Whakapanu Island without changing existing Act 4 completions', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  await page.evaluate(() => localStorage.setItem('poe2-campaign-1.0.0', JSON.stringify({ done: ['3end', '3shark', '3eye'] })))
  await page.reload()
  await page.locator('.poe-acts button').nth(3).click()
  const islands = page.locator('.poe-act').nth(3)
  const next = islands.locator('.poe-pin[aria-current]')
  await expect(next).toContainText('Ange')
  await expect(islands.locator('.poe-hint')).toContainText('Whakapanu Island → Singing Caverns · ↩ Kingsmarch → Shoreline Hideout')
  await next.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Singing Caverns')
  await expect(dialog).toContainText('Diamora')
  await expect(dialog).toContainText('select your hideout')
  await expect(dialog.getByRole('link')).toHaveAttribute('href', 'https://poe2db.tw/us/Hostile_Takeover')
  await dialog.getByText('Mark done').click()
  await expect(next).toContainText('Halls of the Dead')
  await page.reload()
  await expect(page.getByRole('button', { name: /Ange · Hostile Takeover/ })).toHaveAttribute('aria-pressed', 'true')
})

test('existing Chaos completion includes the newly separated key pickup', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  await page.evaluate(() => localStorage.setItem('poe2-campaign-1.0.0', JSON.stringify(['1trial', '2chaos'])))
  await page.reload()
  await expect(page.locator('.poe-ascendancy.complete')).toHaveCount(2)
  await expect(page.getByRole('button', { name: /3. Chimeral Wetlands/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.poe-progress')).toContainText('3 / 36')
})
