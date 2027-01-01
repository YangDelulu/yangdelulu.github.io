import { test, expect } from '@playwright/test'
import { acts as poe1Acts } from '../src/data/poe1Campaign.ts'
import { walkthrough } from '../src/data/poe1Walkthrough.ts'
import { banditState } from '../src/data/poeBandits.ts'

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('https://fonts.googleapis.com/**', route => route.abort())
})

test('one illustrated campaign supports vertical scrolling and act jumps', async ({ page }) => {
  await page.goto('/')
  await page.locator('.orbit-card--poe2').click()
  await expect(page).toHaveURL(/#\/tools\/poe2$/)
  await expect(page.getByText('Patch 1.0.0', { exact: true })).toBeVisible()
  await expect(page.locator('.poe-warning')).toContainText('Layouts vary')
  await expect(page.locator('.poe-act')).toHaveCount(6)
  const atlas = page.locator('.poe-atlas > img')
  await expect(atlas).toHaveAttribute('src', '/images/poe2-atlas.svg')
  await expect(atlas).toHaveJSProperty('naturalWidth', 2400)
  await expect(atlas).toHaveJSProperty('naturalHeight', 6546)
  const acts = page.locator('.poe-acts button')
  await page.mouse.move(3, 400)
  await page.mouse.wheel(0, 560)
  await expect(acts.nth(1)).toHaveAttribute('aria-current', 'step')
  for (let i = 5; i >= 0; i--) {
    await acts.nth(i).click()
    await expect(acts.nth(i)).toHaveAttribute('aria-current', 'step')
    await expect(page.locator('.poe-map').nth(i)).toBeInViewport({ ratio: 1 })
  }
})

test('hover, pin, keyboard, source links and quest locks', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  const acts = page.locator('.poe-acts button')
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: 'Unlock Grim Tangle' }).press('Enter')
  await expect(dialog).toContainText('Renly')
  await expect(dialog).toContainText('Tree of Souls')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await acts.nth(1).click()
  await expect(page.locator('.poe-hint').nth(1)).toContainText('Mawdun Quarry → Mawdun Mine')
  await expect(page.locator('.poe-hint').nth(1)).toContainText('↩ Ardura Caravan')
  await page.getByRole('button', { name: 'Unlock Mawdun Quarry' }).click()
  await expect(dialog).toContainText('Asala')
  await page.getByRole('button', { name: 'Close details' }).click()
  await expect(dialog).toHaveCount(0)
  await acts.nth(4).click()
  const crypt = page.getByRole('button', { name: /3. Blighted Crypt/ })
  await crypt.hover()
  await expect(page.getByRole('tooltip')).toContainText('Hallowed Tombs')
  await page.mouse.move(1, 1)
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await crypt.click()
  await page.mouse.move(1, 1)
  await expect(dialog.getByRole('link')).toHaveAttribute('href', 'https://poe2db.tw/us/The_Blighted')
  await page.mouse.click(1, 1)
  await expect(dialog).toHaveCount(0)
  await crypt.press('Space')
  await dialog.getByText('Mark done').click()
  await page.reload()
  await expect(crypt).toHaveAttribute('aria-pressed', 'true')
  page.once('dialog', d => d.accept())
  await page.getByRole('button', { name: 'Reset all' }).click()
  await expect(crypt).toHaveAttribute('aria-pressed', 'false')
})

test('right click toggles progress, advances to the next act and resumes', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  const next = page.locator('.poe-act').first().locator('.poe-pin[aria-current]')
  const first = page.getByRole('button', { name: /1. Clearfell,/ })
  await first.click({ button: 'right' })
  await expect(next).toContainText('Hunting Grounds')
  await first.click({ button: 'right' })
  for (let i = 1; i <= 6; i++) {
    await expect(next).toHaveAttribute('aria-label', new RegExp('^' + i + '[.]'))
    await next.click({ button: 'right' })
  }
  await expect(next).toHaveCount(0)
  await expect(page.locator('.poe-acts [aria-current]')).toContainText('Act 2')
  await page.reload()
  await expect(page.locator('.poe-acts [aria-current]')).toContainText('Act 2')
  await expect(page.locator('.poe-progress')).toContainText('6 / 36')
  await expect(page.locator('.poe-map').nth(1)).toBeInViewport({ ratio: 1 })
})

for (const { game, edges, pins } of [
  { game: 'poe1', edges: [16, 20, 19, 13, 10, 18, 16, 20, 12, 10], pins: [3, 6, 6, 1, 2, 7, 7, 5, 3, 4] },
  { game: 'poe2', edges: [14, 19, 17, 17, 18, 8], pins: [6, 8, 8, 8, 4, 2] },
]) {
  test.describe(game + ' touch', () => {
    test.use({ hasTouch: true, viewport: { width: 320, height: 740 } })
    test('tapping the selected act brings the next stop back after a pan', async ({ page }) => {
      await page.goto('/#/tools/' + game)
      const next = page.locator('.poe-pin[aria-current]').first()
      await page.locator('.poe-scroll').evaluate(el => { el.scrollLeft = el.scrollWidth })
      await expect(next).not.toBeInViewport()
      await page.locator('.poe-acts button').first().tap()
      await expect(next).toBeInViewport({ ratio: 0.99999 })
    })

    test('phone can tap, fit and pan all acts with storage blocked', async ({ page }) => {
      await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw Error() } }))
      await page.goto('/#/tools/' + game)
      await page.locator('.poe-pin[aria-current]').first().tap()
      await page.getByRole('button', { name: 'Mark done' }).tap()
      await expect(page.getByText(/Storage unavailable/)).toBeVisible()
      const view = page.locator('.poe-scroll')
      for (const [i, button] of (await page.locator('.poe-acts button').all()).entries()) {
        await button.tap()
        await page.getByRole('button', { name: 'Fit map' }).tap()
        expect(await view.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
        await expect(button).toHaveAttribute('aria-current', 'step')
        await page.getByRole('button', { name: 'Enlarge' }).tap()
        expect(await view.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true)
        await expect(button).toHaveAttribute('aria-current', 'step')
        // Intersection ratios can round down on scaled SVGs. Check the four edges directly.
        const pin = page.locator('.poe-pin[aria-current]').nth(i)
        await expect(pin).toBeVisible()
        const bounds = await pin.boundingBox()
        const frame = await view.boundingBox()
        const bar = await page.locator('.poe-bar').boundingBox()
        expect(bounds.x).toBeGreaterThanOrEqual(frame.x)
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(frame.x + frame.width)
        expect(bounds.y).toBeGreaterThanOrEqual(bar.y + bar.height)
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(page.viewportSize().height)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
      }
    })
  })

  test(game + ' keeps the selected act when multiple acts fit at the end of the page', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 1366 })
    await page.goto('/#/tools/' + game)
    await page.locator('.poe-notes').evaluate(notes => { notes.open = false })
    await page.getByRole('button', { name: 'Fit map' }).click()
    const buttons = page.locator('.poe-acts button')
    for (const i of [pins.length - 2, pins.length - 1, 0, pins.length - 1]) {
      await buttons.nth(i).click()
      // Wait for scroll tracking to run after the button's own click handler.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await expect(buttons.nth(i)).toHaveAttribute('aria-current', 'step')
      await expect(page.locator('.poe-map').nth(i)).toBeInViewport({ ratio: 0.99999 })
    }
  })

  test(game + ' labels, arrows and popups fit a laptop screen', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/#/tools/' + game)
    for (const [i, count] of edges.entries()) {
      await page.locator('.poe-acts button').nth(i).click()
      const section = page.locator('.poe-act').nth(i)
      await expect(section.locator('.poe-pin')).toHaveCount(pins[i])
      await expect(section.locator('.poe-start')).toHaveCount(1)
      await expect(section.locator('.poe-town')).toContainText('TOWN')
      await expect(section.locator('.poe-region').first()).toBeVisible()
      await expect(section.locator('.poe-map > g[stroke]')).toHaveCount(count)
      await expect(section.locator('.poe-leg').first()).toBeVisible()
      const clipped = await section.locator('.poe-box').evaluateAll(boxes => boxes.filter(box => {
        const rect = box.getBoundingClientRect()
        return rect.left < 0 || rect.right > innerWidth || rect.top < 0 || rect.bottom > innerHeight ||
          [...box.parentElement.querySelectorAll('text')].some(label => {
            const text = label.getBoundingClientRect()
            return text.left < rect.left || text.right > rect.right
          })
      }).map(box => box.parentElement.textContent))
      expect(clipped).toEqual([])
      const problems = await section.locator('.poe-map').evaluate(svg => {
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
      for (const pin of await section.locator('.poe-pin').all()) {
        await expect(pin.locator('.poe-target')).toHaveText(/\S/)
        await expect(pin.locator('.poe-prize')).toHaveText(/\S/)
        await pin.click()
        await expect(section.locator('.poe-leg').first()).toBeVisible()
        await expect(page.getByRole('dialog')).toBeInViewport({ ratio: 1 })
        await page.keyboard.press('Escape')
      }
      for (const gate of await section.locator('.poe-gate').all()) {
        await gate.click()
        await expect(page.getByRole('dialog')).toContainText('Route requirement')
        await expect(page.getByRole('dialog')).toBeInViewport({ ratio: 1 })
        await page.keyboard.press('Escape')
      }
    }
  })
}

test('ascendancy timing separates access from recommendations and supports early clears', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  await expect(page.locator('.poe-ascendancy')).toHaveCount(2)
  const acts = page.locator('.poe-acts button')
  const sections = page.locator('.poe-act')
  await acts.nth(1).click()
  const desert = sections.nth(1)
  const sekhemas = desert.locator('.poe-ascendancy')
  await expect(sekhemas).toContainText('Balbala → Zarka')
  await expect(sekhemas).toContainText('Suggested after Keth')
  const next = desert.locator('.poe-pin[aria-current]')
  await next.click({ button: 'right' })
  await expect(next).toContainText('Keth')
  await sekhemas.click({ button: 'right' })
  await expect(next).toContainText('Keth')
  await next.click({ button: 'right' })
  await expect(next).toContainText('Bone Pits')
  await acts.nth(2).click()
  const jungle = sections.nth(2)
  const chaos = jungle.locator('.poe-ascendancy')
  await expect(chaos).toContainText('Xyclucian’s key')
  await expect(chaos).toContainText('Suggested after Azak Bog')
  const step = jungle.locator('.poe-pin[aria-current]')
  for (const place of ['Jungle Ruins', 'Venom Crypts', 'Chimeral Wetlands', 'Blackjaw', 'Azak Bog']) {
    await expect(step).toContainText(place)
    await step.click({ button: 'right' })
  }
  await expect(step).toContainText('Temple of Chaos')
  await step.click()
  await expect(page.getByRole('dialog')).toContainText('30 Spirit')
  await expect(jungle.locator('.poe-hint')).toContainText('Chimeral Wetlands → Temple of Chaos')
})

test('MSQ flags distinguish required encounters from optional rewards and stay visible after completion', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  await expect(page.locator('.poe-legend')).toContainText('MSQ objective')
  await expect(page.locator('.poe-msq')).toHaveCount(3)
  for (const [act, name, objective, detail] of [
    [3, 'Chimeral Wetlands', 'Defeat Xyclucian', 'optional Trial of Chaos'],
    [6, 'Oriana’s Dream', 'Defeat Oriana', 'Book of Specialisation'],
    [6, 'Ziggurat Refuge', 'Speak to Doryani', 'Book of Specialisation'],
  ]) {
    await page.locator('.poe-acts button').nth(act - 1).click()
    const pin = page.getByRole('button', { name: new RegExp(name + '.*MSQ') })
    await expect(pin.locator('.poe-msq')).toBeVisible()
    if (act === 3) await expect(pin.locator('.poe-prize')).toContainText('optional')
    await pin.hover()
    await expect(page.getByRole('tooltip')).toContainText('Main quest · ' + objective)
    await pin.click()
    await expect(page.getByRole('dialog')).toContainText(detail)
    await page.getByRole('button', { name: 'Mark done' }).click()
    await expect(pin.locator('.poe-msq')).toBeVisible()
  }
})

test('Ange follows Whakapanu Island without changing existing Act 4 completions', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  await page.evaluate(() => localStorage.setItem('poe2-campaign-1.0.0', JSON.stringify({ done: ['3end', '3shark', '3eye'] })))
  await page.reload()
  await page.locator('.poe-acts button').nth(3).click()
  const islands = page.locator('.poe-act').nth(3)
  const next = islands.locator('.poe-pin[aria-current]')
  await expect(next).toContainText('Ange')
  await expect(islands.locator('.poe-hint')).toContainText('Whakapanu Island → Singing Caverns · ↩ Kingsmarch → Shoreline Hideout')
  await next.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Singing Caverns')
  await expect(dialog).toContainText('Diamora')
  await expect(dialog).toContainText('select your hideout')
  await expect(dialog.getByRole('link')).toHaveAttribute('href', 'https://poe2db.tw/us/Hostile_Takeover')
  await dialog.getByText('Mark done').click()
  await expect(next).toContainText('Halls of the Dead')
  await page.reload()
  await expect(page.getByRole('button', { name: /Ange · Hostile Takeover/ })).toHaveAttribute('aria-pressed', 'true')
})

test('existing Chaos completion includes the newly separated key pickup', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  await page.evaluate(() => localStorage.setItem('poe2-campaign-1.0.0', JSON.stringify(['1trial', '2chaos'])))
  await page.reload()
  await expect(page.locator('.poe-ascendancy.complete')).toHaveCount(2)
  await expect(page.getByRole('button', { name: /3. Chimeral Wetlands/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.poe-progress')).toContainText('3 / 36')
})

test('Wraeclast shows skill book returns, all trials, Labyrinths and Kitava penalties', async ({ page }) => {
  await page.goto('/')
  await page.locator('.orbit-card--poe1').click()
  await expect(page).toHaveURL(/#\/tools\/poe1$/)
  await expect(page.locator('.poe-act')).toHaveCount(10)
  await expect(page.locator('.poe-map').first()).toHaveCSS('background-image', /poe1-atlas\.svg/)
  await expect(page.locator('.poe-trial')).toHaveCount(12)
  await expect(page.locator('.poe-ascendancy')).toHaveCount(3)
  const books = page.locator('.poe-prize').filter({ hasText: /^\+[12] passive/ })
  await expect(books).toHaveCount(23)
  await expect(books.filter({ hasText: 'or a bonus' })).toHaveCount(1)
  await expect(books.filter({ hasText: '+2 passives' })).toHaveCount(1)
  await expect(page.locator('.poe-notes')).toContainText('/passives')
  const acts = page.locator('.poe-acts button')
  const dialog = page.getByRole('dialog')
  await acts.nth(1).click()
  await page.getByRole('button', { name: /The Way Forward/ }).press('Enter')
  await expect(dialog).toContainText('Lioneye’s Watch in Act 1 for Bestel’s book')
  await expect(dialog.getByRole('link')).toHaveAttribute('href', 'https://poedb.tw/us/The_Way_Forward')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Deal with the Bandits/ }).click()
  await expect(page.locator('.poe-act').nth(1).locator('.poe-leg')).toHaveCount(4)
  await expect(dialog).toContainText('Eramir')
  await expect(dialog).toContainText('Kraityn')
  await acts.nth(4).click()
  await expect(page.locator('.poe-act').nth(4)).toContainText('−30% all resistances')
  await acts.last().click()
  await page.getByRole('button', { name: /Merciless Labyrinth/ }).click()
  await expect(dialog).toContainText('before Kitava')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Kitava · final/ }).click()
  await expect(dialog).toContainText('Lani')
  await expect(dialog).toContainText('−60%')
})

test('the two campaigns resume and reset independently through site search', async ({ page }) => {
  await page.goto('/#/tools/poe2')
  await page.locator('.poe-pin').first().click({ button: 'right' })
  async function search(query) {
    await page.getByRole('button', { name: 'Search site' }).click()
    await page.getByRole('searchbox').fill(query)
    await page.getByRole('searchbox').press('Enter')
    await expect(page).toHaveURL('/#/tools/' + query)
  }
  await search('poe1')
  const progress = page.locator('.poe-progress')
  await expect(progress).toContainText('0 / 44')
  for (const pin of await page.locator('.poe-act').first().locator('.poe-pin').all()) {
    await pin.click({ button: 'right' })
  }
  await page.reload()
  await expect(page.locator('.poe-acts [aria-current]')).toContainText('Act 2')
  await expect(progress).toContainText('3 / 44')
  await expect(page.locator('.poe-trial-progress')).toHaveText('1 / 12 trials')
  page.once('dialog', d => d.accept())
  await page.getByRole('button', { name: 'Reset all' }).click()
  await expect(progress).toContainText('0 / 44')
  await expect(page.locator('.poe-trial-progress')).toHaveText('0 / 12 trials')
  await search('poe2')
  await expect(progress).toContainText('1 / 36')
})

test('keyboard focus keeps narrow-map markers in view and can open their details', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/#/tools/poe1')
  const act = page.locator('.poe-act').first()
  await act.getByRole('button', { name: 'Unlock Mud Flats' }).focus()
  await page.keyboard.press('Tab')
  const depths = act.getByRole('button', { name: /Flooded Depths/ })
  await expect(depths).toBeFocused()
  await expect(depths).toBeInViewport({ ratio: 0.99999 })
  await depths.press('Enter')
  await expect(page.getByRole('dialog')).toContainText('Tarkleigh')
  await page.keyboard.press('Escape')
  await expect(depths).toBeFocused()
})

test('PoE1 uses the ten town hubs and counts permanent rewards, not route notes', async ({ page }) => {
  await page.goto('/#/tools/poe1')
  const towns = ['Lioneye’s Watch', 'The Forest Encampment', 'The Sarn Encampment', 'Highgate', 'Overseer’s Tower',
    'Lioneye’s Watch', 'The Bridge Encampment', 'The Sarn Encampment', 'Highgate', 'Oriath Docks']
  await expect(page.locator('.poe-acts span')).toHaveText(towns)
  await expect(page.locator('.poe-act h2')).toHaveText(towns.map((town, i) => 'Act ' + (i + 1) + ' ' + town))
  await expect(page.locator('.poe-town .poe-place')).toHaveText(towns)
  for (const label of [/Optional · Tidal Island/, /Optional · Library/, /Story · Grand Arena/]) {
    await page.getByRole('button', { name: label }).click()
    await expect(page.getByRole('dialog').getByText('Mark done')).toHaveCount(0)
    await page.keyboard.press('Escape')
  }
  await expect(page.locator('.poe-pin')).toHaveCount(44)
  await expect(page.locator('.poe-pin').filter({ hasText: /Faustus|Lilly|Helena/ })).toHaveCount(3)
  await page.evaluate(() => localStorage.setItem('poe1-campaign-3.30.0f', JSON.stringify({ done: ['0tidal', '0prison', '0anger', '2library', '5strand'] })))
  await page.reload()
  await expect(page.locator('.poe-progress')).toContainText('2 / 44')
  await expect(page.locator('.poe-pin[aria-current]').first()).toContainText('Flooded Depths')
})

test('PoE1 directions follow drawn connections, including intermediate floors and optional zones', async ({ page }) => {
  await page.goto('/#/tools/poe1')
  await expect(page.locator('.poe-map')).toHaveCount(10)
  const maps = await page.locator('.poe-map').evaluateAll(maps => maps.map(map =>
    Array.from(map.querySelectorAll('.poe-place'), label => label.textContent)))
  const expected = [
    ['Fetid Pool'], ['The Den', 'Chamber of Sins 1'],
    ['Solaris Temple 1', 'Lunaris Temple 1', 'Archives', 'Sceptre of God', 'Upper Sceptre of God'],
    ['Mines Level 1', 'Kaom’s Dream', 'Daresso’s Dream', 'Belly of the Beast 1'],
    ['Reliquary'], ['Tidal Island'], ['Temple of Decay 1', 'Temple of Decay 2'],
    ['Solaris Temple 1', 'Lunaris Temple 1', 'Hidden Underbelly'], ['Descent'], ['Reliquary'],
  ]
  function legs(path) {
    const ids = path.split(' ')
    return ids.slice(1).map((to, i) => ids[i] + ' ' + to)
  }
  for (const [i, act] of poe1Acts.entries()) {
    expect(maps[i], act.name).toEqual(expect.arrayContaining(expected[i]))
    const paths = [...act.routes, ...act.branches]
    const connected = new Set(paths.flatMap(path => path.split(' ')))
    expect(connected, act.name).toEqual(new Set(Object.keys(act.places)))
    const steps = walkthrough[i]
    expect(steps.filter(step => step.stop).map(step => step.stop), act.name).toEqual(act.stops.map(stop => stop.at))
    expect(steps.filter(step => step.note).map(step => step.note).sort(), act.name).toEqual((act.routeNotes ?? []).map(note => note.at).sort())
    expect(new Set(steps.flatMap(step => step.via.split(' ')).filter(id => id !== '|')), act.name).toEqual(connected)
    const arrows = paths.flatMap(legs)
    for (const stop of [...steps, ...act.stops, ...(act.routeNotes ?? []), ...Object.values(act.decision?.locations ?? {})]) {
      const directions = stop.via.split(' | ').flatMap(legs)
      expect(arrows, act.name + ' · ' + stop.via).toEqual(expect.arrayContaining(directions))
    }
  }
  await page.locator('.poe-acts button').nth(7).click()
  await page.getByRole('button', { name: /Story · Solaris Temple 2/ }).click()
  const act = page.locator('.poe-act').nth(7)
  await expect(act.locator('.poe-hint')).toContainText('Imperial Fields → Solaris Temple 1 → Solaris Temple 2')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Optional · Hidden Underbelly/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Bath House')
  await expect(page.getByRole('dialog').getByText('Mark done')).toHaveCount(0)
})

test('the last skill book in Act 4 leaves the remaining story route available', async ({ page }) => {
  await page.goto('/#/tools/poe1')
  const tab = page.locator('.poe-acts button').nth(3)
  await tab.click()
  await page.getByRole('button', { name: /An Indomitable Spirit/ }).click({ button: 'right' })
  await expect(tab).toHaveAttribute('aria-current', 'step')
  await expect(page.locator('.poe-act').nth(3).locator('.poe-hint')).toContainText('Malachai')
  await page.getByRole('button', { name: /Story · Grand Arena/ }).click()
  await expect(page.locator('.poe-act').nth(3).locator('.poe-hint')).toContainText('Crystal Veins → Daresso’s Dream → Grand Arena')
  await expect(page.getByRole('dialog')).toContainText('Eye of Desire')
})

for (const width of [320, 1280]) {
  test('Act 2 links one bandit plan to three encounters at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 740 })
    await page.goto('/#/tools/poe1')
    const tab = page.locator('.poe-acts button').nth(1)
    await tab.click()
    const group = page.getByRole('radiogroup', { name: /Bandits/ })
    await expect(group).toBeInViewport({ ratio: 0.9999 })
    await expect(group.getByRole('radio', { checked: true })).toHaveCount(0)
    for (const [choice, recipient] of [['all three', 'Eramir'], ['Oak', 'Oak'], ['Kraityn', 'Kraityn'], ['Alira', 'Alira']]) {
      await group.getByRole('radio', { name: new RegExp(choice) }).check()
      await expect(group.getByRole('radio', { checked: true })).toHaveCount(1)
      await expect(group).toContainText('amulets to ' + recipient)
      for (const name of ['Kraityn', 'Oak', 'Alira']) {
        await expect(page.locator('.poe-linked').filter({ hasText: (name === recipient ? 'Help ' : 'Kill ') + name })).toHaveCount(1)
      }
      await expect(page.locator('.poe-progress')).toContainText('0 / 44')
    }
    await page.reload()
    await tab.click()
    await expect(group.getByRole('radio', { name: /Help Alira/ })).toBeChecked()
    await page.getByRole('button', { name: /Deal with the Bandits/ }).click()
    await expect(page.getByRole('dialog')).toContainText('Kill Kraityn and Oak')
    await page.getByRole('dialog').getByRole('checkbox', { name: 'Apex received' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('.poe-progress')).toContainText('1 / 44')
    await expect(page.locator('.poe-checks input:checked')).toHaveCount(4)
    page.once('dialog', d => d.accept())
    await page.getByRole('button', { name: 'Reset all' }).click()
    await expect(group.getByRole('radio', { checked: true })).toHaveCount(0)
    await expect(page.locator('.poe-checks input:checked')).toHaveCount(0)
  })
}

test('each bandit works from the map and the checklist, with one shared hand-in', async ({ page }) => {
  await page.goto('/#/tools/poe1')
  const act = page.locator('.poe-act').nth(1)
  const checks = act.getByRole('checkbox')
  const pins = act.locator('.poe-linked')
  const progress = page.locator('.poe-progress')
  const dialog = page.getByRole('dialog')
  await page.locator('.poe-acts button').nth(1).click()
  await act.getByRole('radio', { name: /Help Alira/ }).check()
  for (const [i, name] of ['Kill Kraityn', 'Help Alira', 'Kill Oak'].entries()) {
    await pins.nth(i).click()
    await dialog.getByRole('checkbox', { name }).check()
    await expect(checks.nth(i)).toBeChecked()
    await expect(dialog.getByRole('checkbox', { name: 'Apex received' })).not.toBeChecked()
    await expect(dialog.getByRole('link')).toHaveAttribute('href', 'https://poedb.tw/us/Deal_with_the_Bandits')
    await page.keyboard.press('Escape')
    await expect(pins.nth(i)).toHaveAttribute('aria-pressed', 'true')
  }
  await expect(progress).toContainText('0 / 44')
  await page.reload()
  await expect(act.getByRole('checkbox', { checked: true })).toHaveCount(3)
  await expect(act.locator('.poe-apex')).toContainText('2/2 amulets')
  await pins.nth(1).press('Enter')
  await dialog.getByRole('checkbox', { name: 'Apex received' }).press('Space')
  await expect(progress).toContainText('1 / 44')
  await expect(checks.last()).toBeChecked()
  await checks.last().uncheck()
  await expect(act.getByRole('checkbox', { checked: true })).toHaveCount(3)
  await expect(progress).toContainText('0 / 44')
  await act.getByRole('radio', { name: /Help Oak/ }).check()
  await expect(checks.first()).toBeChecked()
  await expect(act.getByRole('checkbox', { checked: true })).toHaveCount(1)
  await checks.last().check()
  await pins.first().click({ button: 'right' })
  await expect(checks.last()).toBeChecked()
  await expect(progress).toContainText('1 / 44')
  await expect(checks.first()).toBeDisabled()
  await expect(act.getByRole('radio', { name: /Help Alira/ })).toBeDisabled()
  await checks.last().uncheck()
  await pins.first().click({ button: 'right' })
  await expect(checks.last()).not.toBeChecked()
  await expect(progress).toContainText('0 / 44')
  await expect(act.getByRole('checkbox', { checked: true })).toHaveCount(2)
})

test('a previous Apex save restores the quest, all encounters and its reward', async ({ page }) => {
  await page.goto('/#/tools/poe1')
  await page.evaluate(() => localStorage.setItem('poe1-campaign-3.30.0f', JSON.stringify({
    done: ['1oak', '1west', '1kraityn', '1oak'], choices: { bandits: 'kraityn' },
  })))
  await page.reload()
  await expect(page.locator('.poe-checks').getByRole('checkbox', { checked: true })).toHaveCount(4)
  await expect(page.getByRole('radio', { name: /Help Kraityn/ })).toBeChecked()
  await expect(page.locator('.poe-progress')).toContainText('1 / 44')
  await expect(page.locator('.poe-linked.complete')).toHaveCount(3)
})

test.describe('Act 2 touch checklist', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 } })
  test('advancing keeps the next stop visible and supports a hand-in at the Broken Bridge', async ({ page }) => {
    await page.goto('/#/tools/poe1')
    const section = page.locator('.poe-act').nth(1)
    await page.locator('.poe-acts button').nth(1).tap()
    await section.getByRole('radio', { name: /Help Kraityn/ }).tap()
    for (let i = 0; i < 5; i++) {
      const next = section.locator('.poe-pin[aria-current]')
      await expect(next).toBeInViewport({ ratio: 0.99999 })
      const pin = await next.boundingBox()
      const bar = await page.locator('.poe-bar').boundingBox()
      expect(pin.y).toBeGreaterThanOrEqual(bar.y + bar.height)
      if (i < 4) {
        await next.tap()
        await page.getByRole('button', { name: 'Mark done' }).tap()
      }
    }
    await section.getByRole('checkbox', { name: 'Kill Alira' }).tap()
    await section.getByRole('checkbox', { name: 'Kill Oak' }).tap()
    await section.getByRole('button', { name: /Help Kraityn · Broken Bridge/ }).tap()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('checkbox', { name: 'Help Kraityn' }).tap()
    await expect(page.locator('.poe-progress')).toContainText('4 / 44')
    await dialog.getByRole('checkbox', { name: 'Apex received' }).tap()
    await expect(page.locator('.poe-progress')).toContainText('5 / 44')
    await expect(section.locator('.poe-pin[aria-current]')).toContainText('Safe and Sound')
  })
})

test('acts with story left highlight the way out after the last reward', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/tools/poe1')
  const tabs = page.locator('.poe-acts button')
  for (const i of [0, 1, 2, 3, 4, 8]) {
    await tabs.nth(i).click()
    const section = page.locator('.poe-act').nth(i)
    for (const pin of await section.locator('.poe-pin').all()) {
      await pin.click({ button: 'right' })
    }
    await page.mouse.move(0, 0)
    await expect(tabs.nth(i)).toHaveAttribute('aria-current', 'step')
    await expect(section.locator('.poe-hint')).toContainText('Story continues')
    await expect(section.locator('.poe-leg').first()).toBeVisible()
    await expect(section.locator('[data-continue]')).toBeInViewport({ ratio: 0.99999 })
    await section.locator('.poe-hint button').click()
    await expect(tabs.nth(i + 1)).toHaveAttribute('aria-current', 'step')
  }
})

test('all reward plans and partial bandit saves count only the required amulets', () => {
  const decision = poe1Acts[1].decision
  const locations = ['kraityn', 'west', 'oak']
  for (const plan of ['', 'kraityn', 'west', 'oak', 'all']) {
    for (let mask = 0; mask < 8; mask++) {
      const encounters = locations.filter((_, i) => mask & (1 << i)).map(id => '1' + id)
      for (const claimed of [true, false]) {
        const state = banditState(decision, 1, { choices: { bandits: plan }, encounters, done: claimed ? ['1oak'] : [] })
        const required = plan ? locations.filter(id => id !== plan) : []
        expect(state.required).toBe(required.length)
        expect(state.count).toBe(required.filter(id => encounters.includes('1' + id)).length)
        expect(state.ready).toBe(!claimed && !!plan && required.every(id => encounters.includes('1' + id)))
        if (claimed) {
          expect(state.message).toContain('Apex received')
          expect(state.message).not.toMatch(/hand.in|[Cc]ollect|[Gg]ive|[Bb]ring/)
        }
      }
    }
  }
})

for (const [plan, recipient, kills, place] of [
  ['Help Alira', 'Alira', ['Kraityn', 'Oak'], 'Western Forest'],
  ['Help Kraityn', 'Kraityn', ['Oak', 'Alira'], 'Broken Bridge'],
  ['Help Oak', 'Oak', ['Alira', 'Kraityn'], 'Wetlands'],
  ['Kill all three', 'Eramir', ['Oak', 'Kraityn', 'Alira'], 'The Forest Encampment'],
]) {
  test('Apex hand-in stays complete after reload for ' + recipient, async ({ page }) => {
    await page.goto('/#/tools/poe1')
    const tab = page.locator('.poe-acts button').nth(1)
    const act = page.locator('.poe-act').nth(1)
    await tab.click()
    await act.getByRole('radio', { name: new RegExp(plan) }).check()
    for (const name of kills) await act.getByRole('checkbox', { name: 'Kill ' + name }).check()
    const pin = act.locator('.poe-apex')
    await expect(pin).toContainText(kills.length + '/' + kills.length + ' amulets')
    await expect(act.locator('[data-recipient] .poe-place')).toHaveText(place)
    await pin.click({ button: 'right' })
    await expect(pin).toHaveAttribute('aria-pressed', 'true')
    await expect(act.locator('.poe-choice-title')).toContainText('Apex received from ' + recipient)
    await expect(page.locator('.poe-progress')).toContainText('1 / 44')
    await page.reload()
    await tab.click()
    await expect(pin).toContainText('Apex received')
    await expect(act.locator('[data-recipient]')).toHaveCount(0)
    await expect(act.locator('.poe-choice-title')).not.toContainText('amulets')
    for (const node of await act.locator('.poe-linked,.poe-apex').all()) {
      await node.click()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toContainText('Apex received from ' + recipient)
      await expect(dialog).not.toContainText(/Collect the Apex|[Bb]ring both|Obtain the Apex/)
      await page.keyboard.press('Escape')
    }
    await page.getByRole('button', { name: 'Walkthrough' }).click()
    await expect(act.locator('.poe-step-reward').getByRole('checkbox', { name: 'Apex received' })).toBeChecked()
    await expect(act.locator('.poe-steps')).not.toContainText('Collect the Apex')
    await act.locator('.poe-step-reward').getByRole('checkbox', { name: 'Apex received' }).uncheck()
    await expect(page.locator('.poe-progress')).toContainText('0 / 44')
    await page.getByRole('button', { name: 'Map', exact: true }).click()
    await expect(pin).toHaveAttribute('aria-pressed', 'false')
  })
}

test('returning players can hide optional services and restore their checks in both views', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/tools/poe1')
  const filter = page.getByRole('checkbox', { name: 'Hideout stops' })
  const progress = page.locator('.poe-progress')
  await page.locator('.poe-acts button').nth(1).click()
  const first = page.getByRole('button', { name: /Helena · Safe and Sound/ })
  await expect(first).toContainText('Optional · first hideout')
  await first.click({ button: 'right' })
  await expect(progress).toContainText('1 / 44')
  await filter.uncheck()
  await expect(progress).toContainText('0 / 41')
  await expect(page.locator('.poe-pin')).toHaveCount(41)
  await page.reload()
  await expect(filter).not.toBeChecked()
  await page.getByRole('button', { name: 'Walkthrough' }).click()
  await expect(page.locator('.poe-step-reward')).toHaveCount(41)
  await expect(page.locator('.poe-steps [data-kind=Story] input')).toHaveCount(0)
  await expect(page.locator('.poe-steps [data-kind=Optional] input')).toHaveCount(0)
  await expect(page.locator('.poe-steps')).toHaveCount(10)
  await expect(page.locator('.poe-steps h3:empty')).toHaveCount(0)
  await expect(page.locator('.poe-steps p:empty')).toHaveCount(0)
  expect(await page.locator('.poe-scroll').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await page.locator('.poe-step-reward input').first().check()
  await expect(progress).toContainText('1 / 41')
  await filter.check()
  await expect(progress).toContainText('2 / 44')
  await expect(page.locator('.poe-steps [data-kind=Optional] input')).toHaveCount(3)
  await page.getByRole('button', { name: 'Map', exact: true }).click()
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.poe-pin.complete')).toHaveCount(2)
})
