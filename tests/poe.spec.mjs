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
      await expect(page.locator('.poe-leg').first()).toBeVisible()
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

test('route diagrams show the selected path and explain quest locks', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
  await page.goto('/#/tools/poe2')
  const acts = page.locator('.poe-acts button')
  await expect(page.locator('.poe-warning')).toContainText('Layouts vary')
  const details = page.locator('.poe-detail')
  await page.getByRole('button', { name: 'Unlock Grim Tangle' }).press('Enter')
  await expect(details).toContainText('Renly')
  await expect(details).toContainText('Tree of Souls')
  await page.getByRole('button', { name: 'Back to stop 1' }).click()
  for (const [i, count] of [14, 19, 17, 16, 18, 8].entries()) {
    await acts.nth(i).click()
    await expect(page.locator('.poe-start')).toHaveCount(1)
    await expect(page.locator('.poe-map svg > g[stroke]')).toHaveCount(count)
    await expect(page.locator('.poe-leg').first()).toBeVisible()
    const problems = await page.locator('.poe-map svg').evaluate(svg => {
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
    for (const gate of await page.locator('.poe-gate').all()) {
      await gate.click()
      await expect(details).toContainText('Route requirement')
      await expect(details).toBeInViewport({ ratio: 1 })
    }
  }
  await acts.nth(1).click()
  await expect(page.locator('.poe-hint')).toContainText('Mawdun Quarry → Mawdun Mine')
  await expect(page.locator('.poe-hint')).toContainText('↩ Ardura Caravan')
  await page.getByRole('button', { name: 'Unlock Mawdun Quarry' }).click()
  await expect(details).toContainText('Asala')
  await page.getByRole('button', { name: 'Back to stop 1' }).click()
  await expect(page.locator('.poe-row input').first()).not.toBeChecked()
})
