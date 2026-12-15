import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
})

for (const width of [320, 375, 391, 700, 701, 768, 980, 981, 1100, 1151, 1280]) {
  test(`gravity cards stay separate and within the viewport at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const height = width >= 981 ? 720 : 950
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await expect(page.locator('.orbit-card')).toHaveCount(13)
    await expect(page.locator('.orbit-slot').first()).toHaveCSS('animation-name', 'none')
    const boxes = await page.locator('.orbit-card, .gravity-core').evaluateAll(elements => elements.map(element => {
      const box = element.getBoundingClientRect()
      return { name: element.textContent, x: box.x, y: box.y, right: box.right, bottom: box.bottom }
    }))
    for (const [index, box] of boxes.entries()) {
      if (width >= 981) expect(box.bottom, box.name).toBeLessThanOrEqual(height)
      expect(box.x, box.name).toBeGreaterThanOrEqual(0)
      expect(box.right, box.name).toBeLessThanOrEqual(width)
      for (const other of boxes.slice(index + 1)) {
        expect(box.x < other.right && other.x < box.right && box.y < other.bottom && other.y < box.bottom,
          `${box.name} overlaps ${other.name}`).toBe(false)
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
}

test('the unmarked center toggles the cards and announces its next action', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const core = page.locator('.gravity-core')
  for (const action of ['Gather', 'Expand']) {
    await expect(core).toBeEmpty()
    await expect(core).toHaveAccessibleName(action + ' navigation cards')
    await core.click()
    await expect(core).toHaveAttribute('aria-expanded', String(action === 'Expand'))
  }
})

test('gravity navigation expands, gathers, and opens a destination using the keyboard', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {}))))
  const core = page.getByRole('button', { name: /navigation cards/ })
  await core.focus()
  await page.keyboard.press('Enter')
  await expect(core).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('#orbit-destinations')).toHaveAttribute('inert', '')
  await expect(page.getByRole('navigation', { name: 'Explore the site' }).getByRole('link')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(core).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('navigation', { name: 'Explore the site' }).getByRole('link')).toHaveCount(13)
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {}))))
  await page.keyboard.press('Tab')
  await expect(page.locator('.orbit-card--stories')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/stories$/)
})

test('the Deadlock homepage card opens the planner with keyboard navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const card = page.locator('.orbit-card--deadlock')
  await expect(card).toContainText('Plan power spikes')
  await card.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/tools\/deadlock$/)
  await expect(page.getByRole('heading', { name: 'Breakpoint planner' })).toBeVisible()
  await expect(page.getByRole('slider', { name: 'Souls earned preview' })).toHaveValue('0')
})

test('shared page styling fits all tools and the portfolio on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  for (const route of ['about', 'tools/bg-remover', 'tools/images-to-pdf', 'tools/color-picker', 'tools/unit-converter', 'tools/qr-generator', 'tools/world-clock', 'tools/image-editor', 'tools/braille-art']) {
    await page.goto(`/#/${route}`)
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Page navigation' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(375)
  }
})

test('expanding cards avoids per-frame layout and supports reversing direction', async ({ page }) => {
  await page.goto('/')
  const settle = () => page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))))
  await settle()
  const core = page.getByRole('button', { name: /navigation cards/ })
  await core.focus()
  await page.keyboard.press('Enter')
  await settle()
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  const layoutCount = async () => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'LayoutCount').value
  const before = await layoutCount()
  await page.keyboard.press('Enter')
  await settle()
  // The old left/top animation required a new layout on nearly every frame.
  expect(await layoutCount() - before).toBeLessThan(10)
  await expect(page.locator('.orbit-slot').first()).toHaveCSS('animation-name', 'none')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(150)
  await page.keyboard.press('Enter')
  await settle()
  await expect(core).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('#orbit-destinations')).not.toHaveAttribute('inert')
  await expect(page.locator('.orbit-slot').first()).toHaveCSS('opacity', '1')
  await page.locator('.orbit-card--stories').click()
  await expect(page).toHaveURL(/#\/stories$/)
})
