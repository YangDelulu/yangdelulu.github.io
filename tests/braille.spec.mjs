import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { brailleText } from '../src/lib/braille.ts'

test('six dots map to all 64 Unicode cells with transparent pixels left blank', () => {
  const data = new Uint8ClampedArray(128 * 3 * 4)
  for (let mask = 0; mask < 64; mask++) {
    for (const [bit, [x, y]] of [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]].entries()) {
      const start = ((128 * y) + mask * 2 + x) * 4
      data.fill(mask & (1 << bit) ? 255 : 0, start, start + 3)
      data[start + 3] = 255
    }
  }
  const image = { data, width: 128, height: 3 }
  const expected = Array.from({ length: 64 }, (_, i) => String.fromCharCode(0x2800 + i))
  expect(brailleText(image, 0, false, true)).toBe(expected.join(''))
  expect(brailleText(image, 0, true, false)).toBe(expected.reverse().join(''))
  data.fill(0)
  expect(brailleText(image, 0, true, true)).toBe('⠀'.repeat(64))
})

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
})

test('homepage opens the sample, controls change the text and both exports preserve it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  await page.locator('.orbit-card--braille').click()
  await expect(page.getByRole('heading', { name: 'Braille art' })).toBeVisible()
  await expect(page.locator('.braille-output canvas')).toBeVisible()
  const width = page.getByLabel('Character width')
  await width.clear()
  await width.pressSequentially('32')
  await width.press('Enter')
  await page.getByRole('button', { name: 'Text', exact: true }).click()
  const raw = page.getByLabel('Braille text')
  const original = await raw.inputValue()
  expect(original.split('\n')).toHaveLength(10)
  expect(original.split('\n').every(line => /^[\u2800-\u283f]{32}$/.test(line))).toBe(true)
  await page.getByLabel('Dither').uncheck()
  await expect(raw).not.toHaveValue(original)
  const flat = await raw.inputValue()
  await page.getByLabel('Invert').check()
  await expect(raw).not.toHaveValue(flat)
  const output = await raw.inputValue()
  await page.getByRole('button', { name: 'Copy text' }).click()
  await expect(page.getByText('Copied!')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(output)
  const download = page.waitForEvent('download')
  await page.getByText('Save .txt').click()
  expect(await readFile(await (await download).path(), 'utf8')).toBe(output)
  await width.fill('200')
  await expect(raw).toHaveValue(/^[\u2800-\u283f]{200}\n/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('pasted images respect the width, brightness and clipboard fallback', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await page.goto('/#/tools/braille-art')
  await page.getByLabel('Character width').fill('10')
  await page.evaluate(() => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="12"><rect width="10" height="12" fill="white"/></svg>'
    const clipboardData = new DataTransfer()
    clipboardData.items.add(new File([svg], 'half.svg', { type: 'image/svg+xml' }))
    window.dispatchEvent(new ClipboardEvent('paste', { clipboardData }))
  })
  await expect(page.getByAltText('Original image')).toBeVisible()
  await page.getByText('Copy text').click()
  await expect(page.getByText(/Clipboard unavailable/)).toBeVisible()
  const raw = page.getByLabel('Braille text')
  await expect(raw).toHaveValue(Array(3).fill('⠿⠿⠿⠿⠿⠀⠀⠀⠀⠀').join('\n'))
  await page.getByRole('slider', { name: 'Brightness' }).press('Home')
  await expect(raw).toHaveValue(Array(3).fill('⠀'.repeat(10)).join('\n'))
})
