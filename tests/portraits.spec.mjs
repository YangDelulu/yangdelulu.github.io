import { test, expect } from '@playwright/test'
import destiny from '../src/content/games/destiny/index.ts'
import { annotateStory } from '../src/features/stories/storyMentions.ts'

const portrait = (fromChapter) => ({ src: `https://example.com/${fromChapter}.jpg`, fromChapter })

test('character mentions respect whole names, chapter limits, activity links, and reveal order', () => {
  const characters = [
    { id: 'eris', name: 'Eris Morn', aliases: ['Eris', 'Eris Morn'], images: [portrait('first'), portrait('later')] },
    { id: 'crow', name: 'Crow', aliases: ['Crow'], images: [portrait('later')] },
  ]
  const paragraphs = ['Eris Morn studies Erisian art. Eris returns. Crow waits.', 'Eris remains.']
  const early = annotateStory(paragraphs, [], characters, ['first', 'later'], 'first')
  expect(early[0].mentions).toHaveLength(1)
  expect(early[0].text.slice(early[0].mentions[0].start, early[0].mentions[0].end)).toBe('Eris Morn')
  expect(early[0].mentions[0].images).toHaveLength(1)
  expect(early[1].mentions).toHaveLength(0)
  const later = annotateStory(paragraphs, [], characters, ['first', 'later'], 'later')
  expect(later[0].mentions).toHaveLength(2)
  expect(later[0].mentions[0].images).toHaveLength(2)
  const overlapping = annotateStory(['Eris’s mission ends. Eris rests.'], [{ text: 'Eris’s mission', branchId: 'mission' }], characters, ['first'], 'first')
  expect(overlapping[0].mentions.map((mention) => mention.kind)).toEqual(['activity', 'character'])
  expect(annotateStory(['Erisian Crowbar'], [], characters, ['first', 'later'], 'later')[0].mentions).toHaveLength(0)
})

test('portrait catalog uses unique characters and official sources with valid release gates', () => {
  expect(destiny.characters.length).toBeGreaterThan(15)
  expect(new Set(destiny.characters.map((character) => character.id)).size).toBe(destiny.characters.length)
  const chapterIds = destiny.chapters.map((chapter) => chapter.id)
  for (const character of destiny.characters) {
    expect(character.images.length).toBeGreaterThan(0)
    for (const image of character.images) {
      expect(new URL(image.src).protocol).toBe('https:')
      expect(image.sourceUrl).toBeTruthy()
      expect(new URL(image.sourceUrl).hostname).toMatch(/(^|\.)bungie\.(net|com)$|^www\.ericscottpfeiffer\.com$|^blog\.playstation\.com$/)
      expect(image.alt).toBeTruthy()
      expect(image.permission).toBeTruthy()
      expect(image.width).toBeGreaterThan(0)
      expect(image.height).toBeGreaterThan(0)
      expect(chapterIds).toContain(image.fromChapter)
      if (image.untilChapter) {
        expect(chapterIds).toContain(image.untilChapter)
        expect(chapterIds.indexOf(image.untilChapter)).toBeGreaterThan(chapterIds.indexOf(image.fromChapter))
      }
      if (image.crop) {
        expect(image.crop.x).toBeGreaterThanOrEqual(0)
        expect(image.crop.y).toBeGreaterThanOrEqual(0)
        expect(image.crop.width).toBeGreaterThan(0)
        expect(image.crop.height).toBeGreaterThan(0)
        expect(image.crop.x + image.crop.width).toBeLessThanOrEqual(image.width)
        expect(image.crop.y + image.crop.height).toBeLessThanOrEqual(image.height)
      }
    }
  }
})

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort())
  for (const image of destiny.chapters.flatMap((chapter) => [...(chapter.images ?? []), ...chapter.branches.flatMap((branch) => branch.images ?? [])])) await page.route(image.src, (route) => route.abort())
  for (const image of destiny.characters.flatMap((character) => character.images)) {
    await page.route(image.src, (route) => route.fulfill({
      contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="525" height="150"><rect width="525" height="150" fill="#354b59"/></svg>',
    }))
  }
})

test('desktop hover previews stay hoverable, load on demand, and dismiss with Escape', async ({ page }) => {
  await page.goto('/#/stories/destiny?chapter=dark-below')
  const name = page.locator('#chapter-dark-below .story-character-name').filter({ hasText: /Eris/ })
  await expect(name).toHaveCount(1)
  await expect(page.locator('.story-portrait-image')).toHaveCount(0)
  await name.hover()
  const card = page.getByRole('dialog', { name: /Eris.*portraits/ })
  await expect(card).toBeVisible()
  await expect(card.locator('img')).toHaveJSProperty('naturalWidth', 525)
  await card.hover()
  await expect(card).toBeVisible()
  await page.mouse.move(1250, 10)
  await expect(card).not.toBeVisible()
  await name.hover()
  await expect(card).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card).not.toBeVisible()
  await expect(name).toHaveAttribute('aria-expanded', 'false')
})

test('click and keyboard open a pinned gallery with cycling and focus restoration', async ({ page }) => {
  const character = destiny.characters.find((item) => item.images.length > 1 && item.aliases.includes('Ikora'))
  await page.goto('/#/stories/destiny?chapter=final-shape')
  const name = page.locator(`#chapter-final-shape .story-character-name[data-character-id="${character.id}"]`)
  await name.focus()
  await page.keyboard.press('Enter')
  const card = page.getByRole('dialog', { name: `${character.name} portraits`, exact: true })
  await expect(card).toBeVisible()
  await expect(card.getByRole('button', { name: 'Close portrait' })).toBeFocused()
  const first = await card.locator('img').getAttribute('src')
  await card.getByRole('button', { name: 'Next portrait' }).click()
  await expect(card.locator('img')).not.toHaveAttribute('src', first)
  await card.getByRole('button', { name: 'Previous portrait' }).click()
  await expect(card.locator('img')).toHaveAttribute('src', first)
  await page.keyboard.press('Escape')
  await expect(card).not.toBeVisible()
  await expect(name).toBeFocused()
  await name.click()
  await page.locator('.story-topbar-title').click()
  await expect(card).not.toBeVisible()
})

test('portraits work inside activity panels without closing the parent panel', async ({ page }) => {
  await page.goto('/#/stories/destiny?side=crotas-end')
  const activity = page.getByRole('dialog', { name: 'Crota’s End', exact: true })
  await activity.locator('.story-character-name').filter({ hasText: 'Eris' }).click()
  const portrait = page.getByRole('dialog', { name: /Eris.*portraits/ })
  await expect(portrait).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(portrait).not.toBeVisible()
  await expect(activity).toBeVisible()
})

test('opening a name below the fold survives pending scroll events and reference crops stay framed', async ({ page }) => {
  await page.goto('/#/stories/destiny?chapter=destiny')
  await page.locator('#chapter-destiny .story-character-name[data-character-id="mara"]').click()
  const card = page.getByRole('dialog', { name: 'Mara Sov portraits' })
  await expect(card.locator('img')).toHaveJSProperty('naturalWidth', 525)
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await expect(card).toBeVisible()
  const viewport = await card.locator('.story-portrait-viewport').boundingBox()
  const image = await card.locator('img').boundingBox()
  expect(image.width).toBeGreaterThan(viewport.width)
  await page.evaluate(() => window.scrollBy(0, 80))
  await expect(card).not.toBeVisible()
})

test('touch opens a viewport-contained portrait and failed images leave no broken image', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort())
  await page.route('https://www.bungie.net/**', (route) => route.fulfill({ status: 404, body: 'Removed' }))
  await page.goto('http://127.0.0.1:4173/#/stories/destiny?chapter=dark-below')
  const name = page.locator('#chapter-dark-below .story-character-name').filter({ hasText: /Eris/ })
  await name.tap()
  const card = page.getByRole('dialog', { name: /Eris.*portraits/ })
  await expect(card).toBeVisible()
  const rect = await card.boundingBox()
  expect(rect.x).toBeGreaterThanOrEqual(0)
  expect(rect.x + rect.width).toBeLessThanOrEqual(390)
  await expect(card.locator('img')).toHaveCount(0)
  await expect(card.getByText('Portrait unavailable.')).toBeVisible()
  await card.getByRole('button', { name: 'Close portrait' }).tap()
  await expect(card).not.toBeVisible()
  await expect(name).toBeFocused()
  await context.close()
})


test('possessive names include the complete suffix without swallowing following words', () => {
  const characters = [{ id: 'caiatl', aliases: ['Caiatl'], images: [portrait('first')] }, { id: 'osiris', aliases: ['Osiris'], images: [portrait('first')] }]
  for (const text of ["Caiatl’s Psions wait.", "Caiatl's Psions wait.", "Osiris’ research.", "Osiris's research."]) {
    const [{ mentions }] = annotateStory([text], [], characters, ['first'], 'first')
    expect(text.slice(mentions[0].start, mentions[0].end)).toBe(text.split(' ')[0])
  }
})

test('portrait eras expire exclusively and unknown gates fail closed', () => {
  const characters = [{ id: 'person', aliases: ['Person'], images: [
    { ...portrait('first'), untilChapter: 'later' }, portrait('later'),
    { ...portrait('first'), src: 'invalid', untilChapter: 'missing' },
  ] }]
  const imagesAt = (chapter) => annotateStory(['Person'], [], characters, ['first', 'later'], chapter)[0].mentions[0]?.images
  expect(imagesAt('first').map(i => i.src)).toEqual(['https://example.com/first.jpg'])
  expect(imagesAt('later').map(i => i.src)).toEqual(['https://example.com/later.jpg'])
  expect(imagesAt('missing')).toBeUndefined()
})

test('Savathûn galleries follow the chapter even when returning from later revelations', () => {
  const ids = destiny.chapters.map(c => c.id)
  const imagesAt = chapter => annotateStory(['Savathûn waits.'], [], destiny.characters, ids, chapter)[0].mentions[0]?.images ?? []
  const late = imagesAt('witch-queen')
  expect(late).toHaveLength(1)
  expect(late[0].alt).toContain('Ghost')
  expect(imagesAt('taken-king')).toHaveLength(1)
  expect(imagesAt('splicer-lost')).toHaveLength(2)
  expect(imagesAt('destiny')).toHaveLength(0)
  expect(imagesAt('taken-king').some(i => late.some(l => l.src === i.src))).toBe(false)
})
