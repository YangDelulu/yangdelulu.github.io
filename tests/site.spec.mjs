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
  expect(scripts.some((url) => /imagePdf-|QrGenerator-/.test(url))).toBe(false)
  for (const [path, title] of [
    ['about', 'Yang Lu'], ['tools/bg-remover', 'Simple White BG Editor'],
    ['tools/images-to-pdf', 'Images to PDF'], ['tools/color-picker', 'Color Picker'],
    ['tools/unit-converter', 'Unit Converter'],
    ['tools/qr-generator', 'QR Code Generator'], ['tools/world-clock', 'World Clock'],
    ['tools/image-editor', 'Image Editor'],
  ]) {
    await page.goto(`/#/${path}`)
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page.locator('.back-link')).toBeVisible()
    await expect(page.locator('.back-link')).toHaveCSS('font-size', '12.48px')
  }
  await page.goto('/#/tools/star-force')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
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

test('home and world clock fit a narrow mobile screen', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 })
  for (const route of ['/', '/#/tools/world-clock']) {
    await page.goto(route)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  }
  await page.screenshot({ path: testInfo.outputPath('world-clock-mobile.png'), fullPage: true })
})

for (const tool of ['bg-remover', 'color-picker', 'image-editor', 'images-to-pdf', 'braille-art']) {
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
  const canvas = page.locator('.cp-canvas')
  await expect(canvas).toBeVisible()
  const before = await canvas.boundingBox()
  await canvas.hover({ position: { x: 20, y: 20 } })
  await expect(page.locator('.cp-hex')).toHaveText('#ff0000')
  expect((await canvas.boundingBox()).y).toBe(before.y)
  await canvas.click({ position: { x: 20, y: 20 } })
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

test('site search opens from the keyboard, filters and switches pages without intercepting typing', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('/')
  const search = page.getByRole('searchbox', { name: 'Find a page' })
  await expect(search).toBeFocused()
  await search.fill('missing page')
  await expect(page.getByRole('status')).toContainText('No pages')
  await search.fill('generator')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('dialog').getByRole('link').first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveTitle('QR codes · Yang Lu')
  const textarea = page.getByLabel('Text or URL')
  await textarea.focus()
  await page.keyboard.press('/')
  await expect(textarea).toHaveValue('/')
  const trigger = page.getByRole('button', { name: 'Search site' })
  await trigger.click()
  await expect(search).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.click()
  await search.fill('world clock')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'World Clock' })).toBeVisible()
})

test('QR preview fits on a phone, reports errors and recovers with matching downloads', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 750 })
  await page.goto('/#/tools/qr-generator')
  const text = page.getByLabel('Text or URL')
  const size = page.getByLabel('Size', { exact: true })
  await text.fill('https://example.com')
  await size.fill('1001')
  await expect(page.getByRole('alert')).toContainText('1000')
  await expect(page.getByText('Download PNG')).toHaveCount(0)
  await size.fill('1000')
  await text.fill('x'.repeat(4000))
  await expect(page.getByRole('alert')).toContainText('shorter')
  await text.fill('Hello')
  const preview = page.locator('.qr-preview canvas')
  await expect(preview).toHaveAttribute('width', '1000')
  const box = await preview.boundingBox()
  expect(box.height).toBeCloseTo(box.width, 0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  for (const ext of ['png', 'svg']) {
    const download = page.waitForEvent('download')
    await page.getByText('Download ' + ext.toUpperCase()).click()
    const result = await download
    expect(result.suggestedFilename()).toBe('qrcode.' + ext)
    const data = await readFile(await result.path())
    if (ext === 'png') expect(data.readUInt32BE(16)).toBe(1000)
    else expect(data.toString()).toContain('width="1000"')
  }
})

test('unit suggestions scale only supported unprefixed symbols', async ({ page }) => {
  await page.goto('/#/tools/unit-converter')
  await expect(page.getByLabel(/Cascade/)).toBeChecked()
  await expect(page.locator('.uc-result-smart')).toHaveCount(0)
  await page.getByLabel('Value to convert').fill('0.000002')
  await expect(page.locator('.uc-result-smart')).toHaveText('2 μm')
  await page.getByRole('button', { name: 'Length' }).click()
  await expect(page.getByLabel('Value to convert')).toHaveValue('0.000002')
})

test('image tools expose keyboard crop, protection and page order controls', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/#/tools/image-editor')
  await page.getByLabel('Choose image').setInputFiles(image)
  await page.getByText('Crop (px)').click()
  await page.getByLabel('Width', { exact: true }).fill('150')
  await page.getByLabel('Left', { exact: true }).fill('80')
  await expect(page.getByLabel('Left', { exact: true })).toHaveValue('50')
  await expect(page.getByLabel('Output width')).toHaveValue('150')
  await page.goto('/#/tools/bg-remover')
  await page.getByRole('button', { name: 'Whiten Background' }).click()
  await page.getByLabel('Choose image').setInputFiles(image)
  await page.getByText('Protected area (px)').click()
  await page.getByLabel('Top', { exact: true }).fill('10')
  await expect(page.locator('.bgr-exclude-rect')).toHaveCSS('top', '10px')
  await page.goto('/#/tools/images-to-pdf')
  await page.getByLabel('Choose images').setInputFiles([image, { ...image, name: 'second.svg' }])
  await page.getByRole('button', { name: 'Move second.svg up' }).press('Enter')
  await expect(page.locator('.i2p-item-name')).toHaveText(['second.svg', 'landscape.svg'])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test.describe('device zone', () => {
  test.use({ timezoneId: 'Asia/Kathmandu' })
  test('world clock follows the minute until edited and keeps the device zone available', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-07-01T12:00:10Z') })
    await page.goto('/#/tools/world-clock')
    const zone = page.getByLabel('Your timezone')
    const device = await zone.inputValue()
    await zone.selectOption('Europe/London')
    const date = page.getByLabel('Date & time')
    await expect(date).toHaveValue('2026-07-01T13:00')
    await page.clock.fastForward(60000)
    await expect(date).toHaveValue('2026-07-01T13:01')
    await date.fill('2026-07-01T14:00')
    await page.clock.fastForward(60000)
    await expect(date).toHaveValue('2026-07-01T14:00')
    await page.getByRole('button', { name: 'Now' }).click()
    await expect(date).toHaveValue('2026-07-01T13:02')
    await zone.selectOption(device)
    await expect(date).toHaveValue('2026-07-01T17:47')
  })
})
