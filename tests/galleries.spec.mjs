import { test, expect } from '@playwright/test'
import destiny from '../src/content/games/destiny/index.ts'
import { annotateStory } from '../src/features/stories/storyMentions.ts'

const branches = destiny.chapters.flatMap((chapter) => chapter.branches)
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#354b59"/></svg>'
const mockImage = (route) => route.fulfill({ contentType: 'image/svg+xml', body: svg })

test('every raid, dungeon, and strike has credited artwork', () => {
  for (const branch of branches.filter((b) => ['raid', 'dungeon', 'strike'].includes(b.kind))) {
    expect(branch.images?.length, branch.id).toBeGreaterThan(0)
    expect(new Set(branch.images.map((i) => i.src)).size, branch.id).toBe(branch.images.length)
    for (const image of branch.images) {
      expect(image.width).toBeGreaterThanOrEqual(560)
      expect(image.height).toBeGreaterThanOrEqual(400)
      expect(image.alt).toBeTruthy()
      expect(image.credit).toBeTruthy()
      expect(image.sourceUrl).toBeTruthy()
    }
  }
})

test('portrait frequency and compound names behave consistently in chapters and nested prose', () => {
  const ids = destiny.chapters.map((c) => c.id)
  for (const chapter of destiny.chapters) {
    for (const item of [chapter, ...chapter.branches]) {
      const result = annotateStory(item.paragraphs, item.references ?? [], destiny.characters, ids, chapter.id)
      const names = result.flatMap((p) => p.mentions.filter((m) => m.kind === 'character').map((m) => m.character.id))
      expect(new Set(names).size, item.id).toBe(names.length)
    }
  }
  const result = annotateStory(["Savathûn's Song echoes. SAVATHÛN waits. Savathûn returns."], [], destiny.characters, ids, 'witch-queen')
  expect(result[0].mentions).toHaveLength(1)
  expect(result[0].text.slice(result[0].mentions[0].start, result[0].mentions[0].end)).toBe('SAVATHÛN')
  const boss = annotateStory(["Valus Ta'aurc waits. Valus Ta’aurc falls."], [], destiny.characters, ids, 'destiny')
  expect(boss[0].mentions).toHaveLength(1)
  expect(boss[0].mentions[0].character.id).toBe('valus-taaurc')
})

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort())
  for (const image of destiny.chapters.flatMap((c) => c.images ?? [])) await page.route(image.src, (route) => route.abort())
  for (const image of branches.flatMap((b) => b.images ?? [])) await page.route(image.src, mockImage)
  for (const image of destiny.characters.flatMap((c) => c.images)) await page.route(image.src, mockImage)
})

test('activity galleries load on opening and cycle with keyboard without leaving the story', async ({ page }) => {
  const galleryImages = branches.find((b) => b.id === 'vault-of-glass').images
  const requests = []
  page.on('request', (r) => { if (galleryImages.some((i) => i.src === r.url())) requests.push(r.url()) })
  await page.goto('/#/stories/destiny?chapter=destiny')
  await expect(page.locator('.story-gallery')).toHaveCount(0)
  expect(requests).toHaveLength(0)
  await page.locator('#chapter-destiny .story-inline-detail').filter({ hasText: 'Vault of Glass' }).click()
  const dialog = page.getByRole('dialog', { name: 'Vault of Glass', exact: true })
  const gallery = dialog.getByRole('region', { name: 'Vault of Glass gallery' })
  await expect(gallery.locator('img')).toHaveAttribute('src', galleryImages[0].src)
  expect(requests).not.toContain(galleryImages[1].src)
  await gallery.getByRole('button', { name: 'Next image' }).focus()
  await page.keyboard.press('Enter')
  await expect(gallery.locator('img')).toHaveAttribute('src', galleryImages[1].src)
  await expect(gallery.getByRole('link', { name: /View full image/ })).toHaveAttribute('href', galleryImages[1].src)
  await gallery.getByRole('button', { name: 'Next image' }).click()
  await expect(gallery.locator('img')).toHaveAttribute('src', galleryImages[0].src)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(/chapter=destiny$/)
})

test('failed gallery images are skipped and all-failed galleries disappear', async ({ page }) => {
  const images = branches.find((b) => b.id === 'vault-of-glass').images
  await page.route(images[0].src, (route) => route.abort())
  await page.goto('/#/stories/destiny?chapter=destiny&side=vault-of-glass')
  await expect(page.locator('.story-gallery img')).toHaveAttribute('src', images[1].src)
  await expect(page.locator('.story-gallery-controls')).toHaveCount(0)
  await page.route(images[1].src, (route) => route.abort())
  await page.reload()
  await expect(page.locator('.story-gallery')).toHaveCount(0)
  await expect(page.getByRole('dialog', { name: 'Vault of Glass', exact: true })).toContainText('Atheon')
})

test('mobile strike gallery and boss portrait work inside the same popup', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/#/stories/destiny?chapter=destiny&side=strike-summoning-pits')
  const dialog = page.getByRole('dialog', { name: 'The Summoning Pits', exact: true })
  await dialog.getByRole('button', { name: 'Next image' }).click()
  await dialog.locator('[data-character-id="phogoth"]').click()
  const portrait = page.getByRole('dialog', { name: 'Phogoth portraits' })
  await expect(portrait).toBeVisible()
  const rect = await portrait.boundingBox()
  expect(rect.x).toBeGreaterThanOrEqual(0)
  expect(rect.x + rect.width).toBeLessThanOrEqual(375)
  await page.keyboard.press('Escape')
  await expect(portrait).not.toBeVisible()
  await expect(dialog).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})


test('reused scene images retain a consistent caption', () => {
  const captions = new Map()
  for (const chapter of destiny.chapters) for (const item of [chapter, ...chapter.branches]) for (const image of item.images ?? []) {
    if (captions.has(image.src)) expect(image.caption, item.id).toBe(captions.get(image.src))
    captions.set(image.src, image.caption)
  }
})
