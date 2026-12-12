import { test, expect } from '@playwright/test'

test('campaign pins, progress and route checks work across acts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
  await page.goto('/')
  await page.locator('.orbit-card--poe2').click()
  await expect(page).toHaveURL(/#\/tools\/poe2$/)
  await expect(page.getByText('Patch 1.0.0', { exact: true })).toBeVisible()
  const acts = page.getByRole('navigation', { name: 'Campaign acts' }).getByRole('button')
  const rows = page.locator('.poe-row')
  for (let i = 0; i < 6; i++) {
    await acts.nth(i).click()
    await expect(rows).toHaveCount([6, 8, 7, 7, 4, 2][i])
    await expect(page.locator('.poe-pin')).toHaveCount(await rows.count())
    const overlaps = await page.locator('.poe-box').evaluateAll(labels => {
      const boxes = labels.map(label => label.getBoundingClientRect())
      return labels.filter((_, i) => boxes.some((a, j) => {
        const b = boxes[i]
        return i !== j && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
      })).map(l => l.parentElement.textContent)
    })
    expect(overlaps).toEqual([])
  }
  await expect(rows.first()).toContainText('Church of the Fractured')
  await acts.nth(4).click()
  await page.getByRole('button', { name: /3. Blighted Crypt/ }).press('Enter')
  await expect(page.locator('.poe-detail')).toContainText('Hallowed Tombs')
  await page.getByRole('button', { name: 'Mark done' }).click()
  await page.reload()
  await acts.nth(4).click()
  await expect(rows.nth(2).getByRole('checkbox')).toBeChecked()
  page.once('dialog', d => d.accept())
  await page.getByRole('button', { name: 'Reset all' }).click()
  await expect(rows.nth(2).getByRole('checkbox')).not.toBeChecked()
})

test('phone can fit or pan all maps with storage blocked', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw Error() } }))
  await page.goto('/#/tools/poe2')
  await page.getByRole('button', { name: 'Mark done' }).click()
  await expect(page.getByText(/Storage unavailable/)).toBeVisible()
  for (const button of await page.locator('.poe-acts button').all()) {
    await button.click()
    await page.getByRole('button', { name: 'Fit map' }).click()
    expect(await page.locator('.poe-map').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.getByRole('button', { name: 'Enlarge' }).click()
    await page.locator('.poe-locate').last().click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
})

test('each act fits a laptop screen with towns, travel and reward labels visible', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
  await page.goto('/#/tools/poe2')
  for (const button of await page.locator('.poe-acts button').all()) {
    await button.click()
    await expect(page.locator('.poe-town')).toContainText('TOWN')
    await expect(page.locator('.poe-region').first()).toBeVisible()
    for (const pin of await page.locator('.poe-pin').all()) {
      await expect(pin.locator('.poe-target')).toHaveText(/\S/)
      await expect(pin.locator('.poe-prize')).toHaveText(/\S/)
      await pin.click()
      await expect(page.locator('.poe-detail')).toBeInViewport({ ratio: 1 })
    }
    const clipped = await page.locator('.poe-box').evaluateAll(boxes => boxes.filter(box => {
      const rect = box.getBoundingClientRect()
      return rect.left < 0 || rect.right > innerWidth || rect.top < 0 || rect.bottom > innerHeight ||
        [...box.parentElement.querySelectorAll('text')].some(label => {
          const text = label.getBoundingClientRect()
          return text.left < rect.left || text.right > rect.right
        })
    }).map(box => box.parentElement.textContent))
    expect(clipped).toEqual([])
  }
})
