import { test, expect } from '@playwright/test'
import destiny from '../src/content/games/destiny/index.ts'

test('manuscript has unique stable links and complete raid/dungeon/original-strike coverage', () => {
  const chapters = destiny.chapters
  const branches = chapters.flatMap((chapter) => chapter.branches)
  expect(new Set(chapters.map((chapter) => chapter.id)).size).toBe(chapters.length)
  expect(new Set(branches.map((branch) => branch.id)).size).toBe(branches.length)
  expect(chapters[0].id).toBe('destiny')
  expect(chapters.at(-1).id).toBe('excision')
  expect(branches.filter((branch) => branch.kind === 'raid')).toHaveLength(15)
  expect(branches.filter((branch) => branch.kind === 'dungeon')).toHaveLength(8)
  expect(branches.filter((branch) => branch.kind === 'strike').length).toBeGreaterThanOrEqual(44)
  expect(chapters.flatMap((chapter) => chapter.quotes ?? [])).toHaveLength(9)
  for (const quote of chapters.flatMap((chapter) => chapter.quotes ?? [])) {
    expect(quote.text.split(/\s+/).length).toBeLessThanOrEqual(25)
    expect(new URL(quote.source.url).protocol).toBe('https:')
  }
  for (const item of [...chapters, ...branches]) {
    expect(item.paragraphs.length).toBeGreaterThan(0)
    expect(item.sources.length).toBeGreaterThan(0)
    for (const source of item.sources) expect(new URL(source.url).protocol).toBe('https:')
  }
  for (const branch of branches.filter((branch) => branch.kind === 'lore')) {
    expect(branch.collection).toBeTruthy()
    expect(branch.acquisition).toBeTruthy()
    expect(new URL(branch.originalText.url).protocol).toBe('https:')
  }
  for (const chapter of chapters) {
    const prose = chapter.paragraphs.join(' ')
    const ranges = []
    for (const reference of chapter.references ?? []) {
      expect(reference.text.trim()).toBeTruthy()
      expect(chapter.branches.some((branch) => branch.id === reference.branchId)).toBe(true)
      expect(chapter.paragraphs.filter((paragraph) => paragraph.includes(reference.text))).toHaveLength(1)
      expect(prose.split(reference.text)).toHaveLength(2)
      const start = prose.indexOf(reference.text)
      const end = start + reference.text.length
      expect(ranges.some(([a, b]) => start < b && end > a)).toBe(false)
      ranges.push([start, end])
    }
  }
  // Guard against introducing later cosmology into the opening chapters.
  const earlyText = chapters.slice(0, 5).flatMap((chapter) => chapter.paragraphs).join(' ')
  expect(earlyText).not.toMatch(/Witness|Elsie Bray|Veil|Disciple/)
})

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort())
  for (const image of destiny.chapters.flatMap((chapter) => [...(chapter.images ?? []), ...chapter.branches.flatMap((branch) => branch.images ?? [])])) {
    await page.route(image.src, (route) => route.abort())
  }
})

test('lore opens from the main story and returns there without sibling navigation', async ({ page }, testInfo) => {
  await page.goto('/#/stories/destiny?chapter=taken-king')
  const trigger = page.locator('#chapter-taken-king .story-branch-card').filter({ hasText: 'The history Oryx leaves behind' })
  await trigger.scrollIntoViewIfNeeded()
  await trigger.click()
  const before = await page.evaluate(() => window.scrollY)
  const lore = page.getByRole('dialog', { name: 'The history Oryx leaves behind' })
  await expect(lore).toBeVisible()
  await expect(lore.locator('.story-lore-context')).toContainText('Calcified Fragments')
  await expect(lore.getByRole('link', { name: /Read the original lore/ })).toHaveAttribute('href', /categories\/books-of-sorrow$/)
  await page.screenshot({ path: testInfo.outputPath('lore-card.png') })
  await expect(lore.getByText('Read alongside', { exact: true })).toHaveCount(0)
  await expect(lore.locator('.story-related')).toHaveCount(0)
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(trigger).toBeFocused()
  expect(Math.abs(await page.evaluate(() => window.scrollY) - before)).toBeLessThan(3)
})

test('developer images show credit when available and disappear with their caption on failure', async ({ page }) => {
  const chapter = destiny.chapters.find((item) => item.images?.length)
  const image = chapter.images[0]
  await page.route(image.src, (route) => route.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#314156"/></svg>',
  }))
  await page.goto(`/#/stories/destiny?chapter=${chapter.id}`)
  const figure = page.locator(`#chapter-${chapter.id} .story-figure`).first()
  await figure.scrollIntoViewIfNeeded()
  await expect(figure.locator('img')).toHaveJSProperty('naturalWidth', 640)
  await expect(figure.getByRole('link')).toHaveAttribute('href', image.sourceUrl)
  await page.route(image.src, (route) => route.fulfill({ status: 404, body: 'Removed' }))
  await page.reload()
  await page.locator(`#chapter-${chapter.id}`).scrollIntoViewIfNeeded()
  await expect(page.getByAltText(image.alt)).toHaveCount(0)
  await expect(page.getByText(image.caption, { exact: false })).toHaveCount(0)
  await expect(page.locator(`#chapter-${chapter.id} .story-prose`)).toBeVisible()
})

test('library opens the reader and chapter navigation reaches the intended text', async ({ page }, testInfo) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/#/stories')
  await page.getByRole('link', { name: /A light in the dark/ }).click()
  await expect(page.getByRole('heading', { name: 'A light in the dark', exact: true, level: 1 })).toBeVisible()
  await expect(page.locator('.story-hero-art')).toHaveJSProperty('complete', true)
  await page.screenshot({ path: testInfo.outputPath('reader-desktop.png') })
  await page.getByRole('button', { name: 'Begin with a Ghost' }).click()
  await expect(page).toHaveURL(/chapter=destiny/)
  expect(await page.locator('#chapter-destiny').evaluate((element) => element.getBoundingClientRect().top)).toBeGreaterThanOrEqual(60)
  await page.getByRole('navigation', { name: 'Story chapters' }).getByRole('button', { name: /The Taken King/ }).click()
  await expect(page).toHaveURL(/chapter=taken-king/)
  await expect(page.locator('#chapter-taken-king')).toBeFocused()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('story:destiny:chapter'))).toBe('taken-king')
  expect(errors).toEqual([])
})

test('quotes are independent cards, with context and source links', async ({ page }, testInfo) => {
  await page.goto('/#/stories/destiny?chapter=red-war')
  const card = page.locator('#chapter-red-war .story-quote-card')
  await expect(card.locator('blockquote')).toContainText('Devotion inspires bravery')
  await expect(card.locator('figcaption')).toContainText('The Speaker')
  await expect(card.getByRole('link', { name: 'Dialogue source' })).toHaveAttribute('href', /ishtar-collective/)
  expect(await page.locator('#chapter-red-war .story-prose').innerText()).not.toContain('Devotion inspires bravery')
  await card.scrollIntoViewIfNeeded()
  await card.screenshot({ path: testInfo.outputPath('quote-card.png') })
})

test('side stories restore position and focus; Escape and browser Back both close them', async ({ page }, testInfo) => {
  await page.goto('/#/stories/destiny?chapter=taken-king')
  const trigger = page.locator('#chapter-taken-king .story-inline-detail').filter({ hasText: 'King’s Fall' })
  await trigger.scrollIntoViewIfNeeded()
  const before = await page.evaluate(() => window.scrollY)
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'King’s Fall' })
  await expect(dialog).toBeVisible()
  await expect(page).toHaveURL(/side=kings-fall/)
  await expect(page.getByRole('button', { name: 'Close details' })).toBeFocused()
  await page.screenshot({ path: testInfo.outputPath('side-story-desktop.png') })
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
  expect(Math.abs(await page.evaluate(() => window.scrollY) - before)).toBeLessThan(3)
  await trigger.click()
  await page.goBack()
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('direct branch links close in-place and invalid links are recoverable', async ({ page }) => {
  await page.goto('/#/stories/destiny?side=deep-stone-crypt')
  await expect(page.getByRole('dialog', { name: 'Deep Stone Crypt' })).toBeVisible()
  await page.getByRole('button', { name: 'Close details' }).click()
  await expect(page).toHaveURL(/#\/stories\/destiny$/)
  await page.goto('/#/stories/destiny?side=missing')
  await expect(page.getByRole('alert')).toContainText("isn't in this collection")
  await page.getByRole('button', { name: 'Dismiss' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('campaign events open inline without duplicate side cards or a bottom index', async ({ page }, testInfo) => {
  await page.goto('/#/stories/destiny?chapter=dark-below')
  const chapter = page.locator('#chapter-dark-below')
  const crota = chapter.locator('.story-prose').getByRole('button', { name: 'Crota’s End', exact: true })
  await crota.scrollIntoViewIfNeeded()
  await page.screenshot({ path: testInfo.outputPath('inline-raid-desktop.png') })
  await crota.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Crota’s End' })).toBeVisible()
  await expect(page.getByRole('dialog').getByText('A closer look', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(crota).toBeFocused()
  await expect(chapter.locator('.story-branch-card').filter({ hasText: 'Crota’s End' })).toHaveCount(0)
  await expect(page.locator('#story-activities')).toHaveCount(0)
  await expect(page.getByText('Browse all side stories')).toHaveCount(0)
  await page.goto('/#/stories/destiny?chapter=beyond-light')
  await page.locator('#chapter-beyond-light .story-prose').getByRole('button', { name: /Glassway/ }).click()
  await expect(page.getByRole('dialog', { name: 'The Glassway' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#chapter-beyond-light .story-branch-card').filter({ hasText: 'The Glassway' })).toHaveCount(0)
  await page.goto('/#/stories/destiny?chapter=taken-king')
  await page.locator('#chapter-taken-king .story-branch-card').filter({ hasText: 'The history Oryx leaves behind' }).click()
  await expect(page.getByRole('dialog').getByText('Off the main path', { exact: true })).toBeVisible()
})

test('mobile reader and side panel fit the screen and chapter menu works', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/stories/destiny')
  await expect(page.getByRole('heading', { name: 'A light in the dark', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.screenshot({ path: testInfo.outputPath('reader-mobile.png') })
  await page.getByRole('button', { name: 'Chapters' }).click()
  await page.getByRole('navigation', { name: 'Story chapters' }).getByRole('button', { name: /The Taken King/ }).click()
  await expect(page.getByRole('button', { name: 'Chapters' })).toHaveAttribute('aria-expanded', 'false')
  await page.locator('#chapter-taken-king .story-inline-detail').filter({ hasText: 'King’s Fall' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  expect(await dialog.evaluate((element) => element.getBoundingClientRect().width)).toBeLessThanOrEqual(390)
  await page.screenshot({ path: testInfo.outputPath('side-story-mobile.png') })
  await page.getByRole('button', { name: 'Close details' }).click()
  await expect(dialog).toHaveCount(0)
})
