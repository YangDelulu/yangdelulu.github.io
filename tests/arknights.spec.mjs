import { test, expect } from '@playwright/test'
import arknights from '../src/content/games/arknights/index.ts'
import { earlyEvents } from '../src/content/games/arknights/events-early.ts'
import { lateEvents } from '../src/content/games/arknights/events-late.ts'

test('global coverage preserves episode order, event chains, and resolvable details', () => {
  const chapters = arknights.chapters
  const ids = chapters.map((chapter) => chapter.id)
  const branches = chapters.flatMap((chapter) => chapter.branches)
  expect(ids.filter((id) => id.startsWith('episode-'))).toEqual(
    Array.from({ length: 17 }, (_, index) => `episode-${String(index).padStart(2, '0')}`),
  )
  expect(ids.at(-1)).toBe('people-a-people')
  expect(new Set(ids).size).toBe(ids.length)
  expect(new Set(branches.map((branch) => branch.id)).size).toBe(branches.length)
  for (const chapterId of [...Object.keys(earlyEvents), ...Object.keys(lateEvents)]) {
    expect(ids).toContain(chapterId)
  }
  for (const sequence of [
    ['episode-06', 'darknights-memoir', 'episode-07'],
    ['episode-08', 'walk-in-the-dust', 'vigilo', 'episode-09'],
    ['episode-11', 'firelight', 'episode-12', 'lone-trail', 'episode-13', 'babel', 'episode-14'],
    ['episode-14', 'grand-overture', 'elegies', 'episode-15', 'masses-travels', 'episode-16', 'people-a-people'],
  ]) {
    expect(sequence.map((id) => ids.indexOf(id))).toEqual(sequence.map((id) => ids.indexOf(id)).sort((a, b) => a - b))
  }
  const branchIds = branches.map((branch) => branch.id)
  for (const sequence of [
    ['grani', 'under-tides', 'stultifera-navis', 'path-of-life'],
    ['maria-nearl', 'near-light'],
    ['ancient-forge', 'who-is-real', 'invitation-wine', 'vernal-winds', 'here-people-sows', 'joy-reunion', 'thousand-autumns'],
    ['break-the-ice', 'silberneherze', 'retracing'],
    ['code-of-brawl', 'il-siracusano', 'portatori', 'crossing'],
  ]) {
    const positions = sequence.map((id) => branchIds.indexOf(id))
    expect(positions.every((index) => index >= 0)).toBe(true)
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
  }
  for (const item of [...chapters, ...branches]) {
    expect(item.paragraphs.length).toBeGreaterThan(1)
    expect(item.sources.length).toBeGreaterThan(0)
    for (const source of item.sources) expect(new URL(source.url).protocol).toBe('https:')
  }
  for (const chapter of chapters) {
    for (const reference of chapter.references ?? []) {
      expect(chapter.branches.some((branch) => branch.id === reference.branchId)).toBe(true)
      expect(chapter.paragraphs.join(' ').split(reference.text)).toHaveLength(2)
    }
  }
  const opening = chapters.slice(0, ids.indexOf('darknights-memoir')).flatMap((chapter) => chapter.paragraphs).join(' ')
  expect(opening).not.toMatch(/Priestess|Theresa|Oracle|Assimilated Universe/)
})

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort())
})

test('library keeps manuscripts deferred and opens the Arknights cover and full story', async ({ page }, testInfo) => {
  const scripts = []
  const errors = []
  page.on('request', (request) => { if (request.resourceType() === 'script') scripts.push(request.url()) })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/#/stories')
  await expect(page.getByRole('link', { name: /A light in the dark/ })).toBeVisible()
  const book = page.getByRole('link', { name: /A tomorrow worth saving/ })
  await expect(book).toBeVisible()
  expect(scripts.some((url) => /(?:ArknightsStory|DestinyStory)-/.test(url))).toBe(false)
  await page.screenshot({ path: testInfo.outputPath('library.png'), fullPage: true })
  await book.click()
  await expect(page.getByRole('heading', { level: 1, name: 'A tomorrow worth saving' })).toBeVisible()
  await expect(page.locator('.story-hero-art')).toHaveJSProperty('naturalWidth', 1200)
  expect(scripts.some((url) => /DestinyStory-/.test(url))).toBe(false)
  await expect(page.locator('[data-story-chapter]')).toHaveCount(27)
  await page.screenshot({ path: testInfo.outputPath('arknights-desktop.png') })
  await page.getByRole('button', { name: 'Wake up in Chernobog' }).click()
  await expect(page).toHaveURL(/chapter=episode-00/)
  await expect(page.locator('#chapter-episode-00')).toBeFocused()
  expect(errors).toEqual([])
})

test('optional events stay between chapters and restore focus and reading position', async ({ page }) => {
  await page.goto('/#/stories/arknights?chapter=episode-06')
  const chapter = page.locator('#chapter-episode-06')
  const trigger = chapter.getByRole('button', { name: /Children of Ursus/ })
  await trigger.scrollIntoViewIfNeeded()
  const before = await page.evaluate(() => window.scrollY)
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Children of Ursus' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('school where they were trapped')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
  expect(Math.abs(await page.evaluate(() => window.scrollY) - before)).toBeLessThan(3)
  await trigger.click()
  await page.goBack()
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
  expect(await chapter.evaluate((element) => element.nextElementSibling.id)).toBe('chapter-darknights-memoir')
})

test('main-story events stay in prose and bookmarks remain separate from Destiny', async ({ page }) => {
  await page.goto('/#/stories/arknights?chapter=episode-10')
  await page.evaluate(() => localStorage.setItem('story:destiny:chapter', 'taken-king'))
  const chapter = page.locator('#chapter-episode-10')
  const trigger = chapter.locator('.story-inline-detail').filter({ hasText: 'Dorothy’s Vision' })
  await trigger.scrollIntoViewIfNeeded()
  await trigger.click()
  await expect(page.getByRole('dialog', { name: 'Dorothy’s Vision' })).toBeVisible()
  await expect(chapter.locator('.story-branch-card').filter({ hasText: 'Dorothy’s Vision' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Close details' }).click()
  await page.getByRole('navigation', { name: 'Story chapters' }).getByRole('button', { name: /Babel/ }).click()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('story:arknights:chapter'))).toBe('babel')
  expect(await page.evaluate(() => localStorage.getItem('story:destiny:chapter'))).toBe('taken-king')
  await page.reload()
  await page.getByRole('button', { name: /Continue at Babel/ }).click()
  await expect(page.locator('#chapter-babel')).toBeFocused()
})

test('mobile chapters and direct event links fit the viewport', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/stories/arknights?chapter=episode-16&side=crossing')
  await expect(page.getByRole('dialog', { name: 'Crossing' })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('arknights-event-mobile.png') })
  await page.getByRole('button', { name: 'Close details' }).click()
  await expect(page).toHaveURL(/chapter=episode-16$/)
  await page.getByRole('button', { name: 'Chapters' }).click()
  await page.getByRole('navigation', { name: 'Story chapters' }).getByRole('button', { name: /People, A People/ }).click()
  await expect(page.locator('#chapter-people-a-people')).toBeFocused()
  await expect(page.getByRole('button', { name: 'Chapters' })).toHaveAttribute('aria-expanded', 'false')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.screenshot({ path: testInfo.outputPath('arknights-mobile.png') })
})
