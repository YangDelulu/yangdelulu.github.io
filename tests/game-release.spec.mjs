import { expect, test } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'
import dota from '../src/data/dota.json' with { type: 'json' }
import deadlock from '../src/data/deadlock.json' with { type: 'json' }

test('production bundles exclude review records and job messages', () => {
  const assets = new URL('../dist/assets/', import.meta.url)
  const bundles = readdirSync(assets).filter(name => name.endsWith('.js'))
    .map(name => readFileSync(new URL(name, assets), 'utf8')).join('\n')
  const notes = [...dota.maintenance.issues.map(issue => issue.id), ...deadlock.review.map(entry => entry.reason),
    'manualReviews', 'Newer game data is awaiting review', 'The latest data check was unavailable']
  expect(notes.filter(text => bundles.includes(text))).toEqual([])
})

test('Deadlock shows its saved snapshot without workflow status', async ({ page }) => {
  await page.goto('/#/tools/deadlock')
  await expect(page.locator('.dl-snapshot')).toHaveText('Snapshot ' + deadlock.source.retrievedAt.slice(0, 10) + ' UTC')
  await expect(page.getByRole('heading', { name: 'Curiosity shop' })).toBeVisible()
})
