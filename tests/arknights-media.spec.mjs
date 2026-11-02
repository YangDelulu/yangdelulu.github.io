import { test, expect } from '@playwright/test'
import arknights from '../src/content/games/arknights/index.ts'
import { annotateStory } from '../src/features/stories/storyMentions.ts'

const ids = arknights.chapters.map((chapter) => chapter.id)
const media = [
  ...arknights.characters.flatMap((character) => character.images),
  ...arknights.chapters.flatMap((chapter) => [...chapter.images, ...chapter.branches.flatMap((branch) => branch.images)]),
]
const imagesAt = (name, chapter) => annotateStory([name], [], arknights.characters, ids, chapter)[0].mentions[0]?.images ?? []

test('Arknights populates portraits, dialogue, illustrations, event galleries, and archival lore', () => {
  expect(arknights.characters.length).toBeGreaterThan(30)
  expect(new Set(arknights.characters.map((character) => character.id)).size).toBe(arknights.characters.length)
  expect(arknights.chapters.filter((chapter) => chapter.images.length).length).toBeGreaterThan(5)
  expect(arknights.chapters.flatMap((chapter) => chapter.quotes)).toHaveLength(5)
  for (const chapter of arknights.chapters) {
    for (const branch of chapter.branches) {
      expect(branch.images.length, branch.id).toBeGreaterThan(0)
      if (branch.kind === 'lore') {
        expect(branch.collection).toBeTruthy()
        expect(branch.acquisition).toBeTruthy()
        expect(branch.originalText.url).toMatch(/^https:/)
      }
    }
    for (const quote of chapter.quotes) {
      expect(quote.text.split(/\s+/).length).toBeLessThanOrEqual(25)
      expect(quote.speaker).toBeTruthy()
      expect(quote.context).toBeTruthy()
      expect(quote.source.url).toMatch(/^https:/)
    }
  }
  for (const image of media) {
    expect(new URL(image.src).hostname).toBe('webusstatic.yo-star.com')
    expect(image.sourceUrl).toMatch(/^https:/)
    expect(image.alt).toBeTruthy()
    expect(image.credit).toBeTruthy()
    expect(image.permission).toBeTruthy()
    expect(image.width).toBeGreaterThan(0)
    expect(image.height).toBeGreaterThan(0)
    if (image.fromChapter) expect(ids).toContain(image.fromChapter)
    if (image.untilChapter) expect(ids.indexOf(image.untilChapter)).toBeGreaterThan(ids.indexOf(image.fromChapter))
    if (image.crop) {
      expect(image.crop.x).toBeGreaterThanOrEqual(0)
      expect(image.crop.y).toBeGreaterThanOrEqual(0)
      expect(image.crop.x + image.crop.width).toBeLessThanOrEqual(image.width)
      expect(image.crop.y + image.crop.height).toBeLessThanOrEqual(image.height)
    }
  }
})

test('later identities and appearances stay out of early chapters when returning from the ending', () => {
  expect(imagesAt('Mon3tr', 'episode-16')).not.toHaveLength(0)
  expect(imagesAt('Mon3tr', 'episode-08')).toHaveLength(0)
  expect(imagesAt('Theresa', 'episode-00')).toHaveLength(0)
  expect(imagesAt('Theresa', 'darknights-memoir')).not.toHaveLength(0)
  expect(imagesAt("Wiš'adel", 'babel')).toHaveLength(0)
  expect(imagesAt("Wiš'adel", 'episode-14')).not.toHaveLength(0)
  const late = imagesAt('Amiya', 'episode-14')
  const early = imagesAt('Amiya', 'episode-00')
  expect(late).not.toHaveLength(0)
  expect(early.length).toBeGreaterThan(1)
  expect(early.some((image) => late.some((later) => later.src === image.src))).toBe(false)
  const mentions = annotateStory(["Kal'tsit's advice. Kal’tsit listens. Maria Nearl speaks."], [], arknights.characters, ids, 'episode-07')[0]
  expect(mentions.mentions.map((mention) => mention.character.id)).toEqual(['kaltsit', 'maria'])
  expect(mentions.text.slice(mentions.mentions[0].start, mentions.mentions[0].end)).toBe("Kal'tsit's")
})

async function mockMedia(page, fail = false) {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort())
  await page.route('https://webusstatic.yo-star.com/**', (route) => fail ? route.abort() : route.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080"><rect width="1920" height="1080" fill="#354b59"/></svg>',
  }))
}

test('main prose supports hover, pinned portrait cycling, and original-image links', async ({ page }) => {
  await mockMedia(page)
  await page.goto('/#/stories/arknights?chapter=episode-00')
  await expect(page.locator('.story-portrait-image')).toHaveCount(0)
  const name = page.locator('#chapter-episode-00 [data-character-id="amiya"]')
  await expect(name).toHaveCount(1)
  await name.hover()
  const card = page.getByRole('dialog', { name: 'Amiya portraits' }).filter({ visible: true })
  await expect(card).toBeVisible()
  await card.hover()
  await expect(card).toBeVisible()
  await page.keyboard.press('Escape')
  await name.focus()
  await page.keyboard.press('Enter')
  const first = await card.locator('img').getAttribute('src')
  await card.getByRole('button', { name: 'Next portrait' }).click()
  await expect(card.locator('img')).not.toHaveAttribute('src', first)
  await expect(card.getByRole('link', { name: /View original/ })).toHaveAttribute('href', /^https:\/\/webusstatic/)
  await card.getByRole('button', { name: 'Close portrait' }).click()
  await expect(name).toBeFocused()
})

test('event galleries cycle and nested portraits close without losing the event or reading position', async ({ page }) => {
  await mockMedia(page)
  await page.goto('/#/stories/arknights?chapter=episode-05')
  const trigger = page.locator('#chapter-episode-05').getByRole('button', { name: /Code of Brawl/ })
  await trigger.scrollIntoViewIfNeeded()
  const scroll = await page.evaluate(() => scrollY)
  await trigger.click()
  const panel = page.getByRole('dialog', { name: 'Code of Brawl', exact: true })
  const gallery = panel.getByRole('region', { name: 'Code of Brawl gallery' })
  const first = await gallery.locator('img').getAttribute('src')
  await gallery.getByRole('button', { name: 'Next image' }).click()
  await expect(gallery.locator('img')).not.toHaveAttribute('src', first)
  const texas = panel.locator('[data-character-id="texas"]')
  await texas.click()
  const card = page.getByRole('dialog', { name: 'Texas portraits', exact: true }).filter({ visible: true })
  await expect(card).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card).toHaveCount(0)
  await expect(panel).toBeVisible()
  await expect(texas).toBeFocused()
  await page.getByRole('button', { name: 'Close details' }).click()
  await expect(trigger).toBeFocused()
  expect(Math.abs(await page.evaluate(() => scrollY) - scroll)).toBeLessThan(3)
})

test('operator archives expose acquisition context and original texts', async ({ page }) => {
  await mockMedia(page)
  await page.goto('/#/stories/arknights?chapter=episode-08&side=rosmontis-files')
  const panel = page.getByRole('dialog', { name: 'Rosmontis · A place to remember' })
  await expect(panel).toContainText('100% Trust')
  await expect(panel.getByRole('link', { name: /Read Rosmontis/ })).toHaveAttribute('href', 'https://arknights.wiki.gg/wiki/Rosmontis/File')
  await expect(panel.locator('[data-character-id="rosmontis"]')).toHaveCount(1)
})

test('mobile portraits fit, failed artwork clears captions, and gallery links retain originals', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  await mockMedia(page, true)
  await page.goto('http://127.0.0.1:4173/#/stories/arknights?chapter=episode-06')
  const name = page.locator('#chapter-episode-06 [data-character-id="amiya"]')
  await name.tap()
  const card = page.getByRole('dialog', { name: 'Amiya portraits' }).filter({ visible: true })
  await expect(card.getByText('Portrait unavailable.')).toBeVisible()
  await expect(card.locator('img')).toHaveCount(0)
  const rect = await card.boundingBox()
  expect(rect.x).toBeGreaterThanOrEqual(0)
  expect(rect.x + rect.width).toBeLessThanOrEqual(390)
  await card.getByRole('button', { name: 'Close portrait' }).tap()
  await expect(name).toBeFocused()
  await expect(page.locator('#chapter-episode-06 .story-figure')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await context.close()
})
