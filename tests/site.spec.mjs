import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const image = {
  name: 'landscape.svg', mimeType: 'image/svg+xml',
  buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="red"/></svg>'),
}

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort())
})

test('home defers tools; all recovered routes load and unknown routes offer a way home', async ({ page }) => {
  const scripts = []
  const errors = []
  page.on('request', (request) => { if (request.resourceType() === 'script') scripts.push(request.url()) })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /A few things/ })).toBeVisible()
  expect(scripts.some((url) => /imagePdf-|QrGenerator-|StarForce-/.test(url))).toBe(false)
  for (const [path, title] of [
    ['about', 'Yang Lu'], ['tools/bg-remover', 'Simple White BG Editor'],
    ['tools/images-to-pdf', 'Images to PDF'], ['tools/color-picker', 'Color Picker'],
    ['tools/star-force', 'Star Force Simulator'], ['tools/unit-converter', 'Unit Converter'],
    ['tools/qr-generator', 'QR Code Generator'], ['tools/world-clock', 'World Clock'],
    ['tools/image-editor', 'Image Editor'],
  ]) {
    await page.goto(`/#/${path}`)
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page.locator('.back-link')).toBeVisible()
    await expect(page.locator('.back-link')).toHaveCSS('font-size', '12.48px')
  }
  await page.goto('/#/missing')
  await page.getByRole('link', { name: 'Return home' }).click()
  await expect(page.getByRole('heading', { name: /A few things/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('a failed lazy page can return home without a blank screen', async ({ page }) => {
  await page.route('**/assets/UnitConverter-*.js', (route) => route.abort())
  await page.goto('/#/tools/unit-converter')
  await expect(page.getByRole('alert')).toContainText("This page couldn't load")
  await page.getByRole('link', { name: 'Return home' }).click()
  await expect(page.getByRole('heading', { name: /A few things/ })).toBeVisible()
})

test('Star Force recovers after unavailable or invalid rates and rejects fractional stars', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  let invalid = false
  await page.route('**/data/rates.json', (route) => route.fulfill({
    status: invalid ? 200 : 503, contentType: 'application/json', body: '{}',
  }))
  await page.goto('/#/tools/star-force')
  await page.getByRole('button', { name: 'Simulate', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Could not load probabilities')
  await expect(page.getByLabel('Start', { exact: true })).toBeEnabled()
  invalid = true
  await page.getByRole('button', { name: 'Simulate', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Invalid probability table')
  await page.getByLabel('Start', { exact: true }).fill('15.5')
  await page.getByRole('button', { name: 'Simulate', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('whole number')
  expect(errors).toEqual([])
})

test('Star Force instant runs can be stopped; first manual tap actually rolls', async ({ page }) => {
  const rates = Array.from({ length: 30 }, (_, recover) => ({ success: 0, maintain: 1, destruction: 0, recover }))
  await page.route('**/data/rates.json', (route) => route.fulfill({ json: rates }))
  await page.goto('/#/tools/star-force')
  await page.getByRole('button', { name: 'Tap', exact: true }).click()
  await expect(page.locator('.sf-log-entry')).toHaveCount(1)
  await page.getByLabel('Instant results').check()
  await page.getByRole('button', { name: 'Simulate', exact: true }).click()
  await expect(page.locator('.sf-log-entry')).toHaveCount(10000)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Simulate', exact: true })).toBeVisible()
})

test('Stop cancels a pending long roll delay immediately', async ({ page }) => {
  const rates = Array.from({ length: 30 }, (_, recover) => ({ success: 0, maintain: 1, destruction: 0, recover }))
  await page.route('**/data/rates.json', (route) => route.fulfill({ json: rates }))
  await page.goto('/#/tools/star-force')
  await page.getByLabel('Roll delay').fill('60000')
  await page.getByRole('button', { name: 'Simulate', exact: true }).click()
  await expect(page.locator('.sf-log-entry')).toHaveCount(1)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Simulate', exact: true })).toBeVisible()
})

test('home and world clock fit a narrow mobile screen', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 })
  for (const route of ['/', '/#/tools/world-clock']) {
    await page.goto(route)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  }
  await page.screenshot({ path: testInfo.outputPath('world-clock-mobile.png'), fullPage: true })
})

for (const tool of ['bg-remover', 'color-picker', 'image-editor', 'images-to-pdf']) {
  test(`${tool} releases uploaded file URLs on leaving the page`, async ({ page }) => {
    await page.addInitScript(() => {
      const create = URL.createObjectURL.bind(URL)
      const revoke = URL.revokeObjectURL.bind(URL)
      window.ownedUrls = new Set()
      URL.createObjectURL = (blob) => { const url = create(blob); window.ownedUrls.add(url); return url }
      URL.revokeObjectURL = (url) => { window.ownedUrls.delete(url); revoke(url) }
    })
    await page.goto(`/#/tools/${tool}`)
    await page.locator('input[type=file]').setInputFiles(image)
    await expect.poll(() => page.evaluate(() => window.ownedUrls.size)).toBe(1)
    if (tool === 'image-editor') await expect(page.locator('.ime-preview img')).toBeVisible()
    await page.getByRole('link', { name: /Home/ }).click()
    await expect(page.getByRole('heading', { name: /A few things/ })).toBeVisible()
    expect(await page.evaluate(() => window.ownedUrls.size)).toBe(0)
  })
}

test('PDF export preserves landscape and rotation; decode failures are visible', async ({ page }) => {
  await page.goto('/#/tools/images-to-pdf')
  await page.locator('input[type=file]').setInputFiles([image, { ...image, name: 'rotated.svg' }])
  await page.getByRole('button', { name: 'Rotate', exact: true }).nth(1).click()
  await page.getByLabel('Page size').selectOption('fit')
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: /Create PDF/ }).click()
  const pdf = await readFile(await (await downloadPromise).path(), 'latin1')
  const boxes = [...pdf.matchAll(/\/MediaBox \[([^\]]+)\]/g)].map((m) => m[1].split(/\s+/).map(Number))
  expect(boxes).toEqual([[0, 0, 150, 75], [0, 0, 75, 150]])
  await page.locator('input[type=file]').setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not an image') })
  await page.getByRole('button', { name: /Create PDF/ }).click()
  await expect(page.getByRole('alert')).toContainText('Could not create the PDF')
  await expect(page.getByRole('button', { name: /Create PDF/ })).toBeEnabled()
})

test('clipboard denial reports failure rather than showing Copied', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: () => Promise.reject(new Error('denied')) },
  }))
  await page.goto('/#/tools/color-picker')
  await page.locator('input[type=file]').setInputFiles(image)
  await page.locator('.cp-canvas').click({ position: { x: 20, y: 20 } })
  await page.getByRole('button', { name: '#ff0000', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Could not copy')
  await expect(page.getByText('Copied!', { exact: true })).toHaveCount(0)
})

test('image crop responds to touch pointers and small resizes stay above zero', async ({ page }) => {
  await page.goto('/#/tools/image-editor')
  await page.locator('input[type=file]').setInputFiles(image)
  const handle = page.locator('.ime-crop-handle--br')
  await expect(handle).toBeVisible()
  const box = await handle.boundingBox()
  await handle.dispatchEvent('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: box.x, clientY: box.y })
  await page.locator('body').dispatchEvent('pointermove', { pointerId: 1, pointerType: 'touch', clientX: box.x - 40, clientY: box.y - 20 })
  await page.locator('body').dispatchEvent('pointerup', { pointerId: 1, pointerType: 'touch' })
  await expect(page.locator('.ime-original-info')).toContainText('crop 160 × 80')
  await page.locator('.ime-input--small').first().fill('1')
  await expect(page.locator('.ime-input--small').nth(1)).toHaveValue('1')
})

test('world clock respects date-specific city offsets and detects skipped local times', async ({ page }) => {
  await page.goto('/#/tools/world-clock')
  await page.getByLabel('Your timezone').selectOption('Europe/London')
  await page.getByLabel('Date & time').fill('2026-07-01T13:00')
  const toronto = page.locator('.tz-city-row').filter({ has: page.locator('.tz-city-row-name', { hasText: 'Toronto' }) })
  await expect(toronto).toContainText('8:00 AM')
  await expect(toronto).toContainText('UTC-4')
  await page.getByLabel('Your timezone').selectOption('America/Edmonton')
  await page.getByLabel('Date & time').fill('2026-03-08T02:30')
  await expect(page.getByRole('alert')).toContainText('do not exist')
  await page.getByRole('button', { name: 'Now', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
})
