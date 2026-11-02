import { test, expect } from '@playwright/test'
import { createImagePdf, addImagePage } from '../src/lib/imagePdf.ts'
import { dateTimeInput, resolveLocalTime, utcOffset } from '../src/lib/timeZones.ts'
import { parseRates } from '../src/lib/starForce.ts'
import { readFileSync } from 'node:fs'

test('fit-to-image PDF preserves landscape, portrait and square page dimensions', () => {
  const pdf = createImagePdf(1200, 800)
  expect(pdf.internal.pageSize.getWidth()).toBeCloseTo(1200)
  expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(800)
  for (const [width, height] of [[800, 1200], [1200, 800], [400, 400]]) {
    addImagePage(pdf, width, height)
    expect(pdf.internal.pageSize.getWidth()).toBeCloseTo(width)
    expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(height)
  }
})

test('city offsets follow the selected date and support fractional-hour zones', () => {
  expect(utcOffset(new Date('2026-07-01T12:00Z'), 'Europe/London')).toBe(1)
  expect(utcOffset(new Date('2026-01-01T12:00Z'), 'Europe/London')).toBe(0)
  expect(dateTimeInput(new Date('2026-07-01T23:30Z'), 'Asia/Kathmandu')).toBe('2026-07-02T05:15')
})

test('local dates resolve through DST gaps, repeats and half-hour transitions', () => {
  expect(resolveLocalTime('2026-03-08T02:30', 'America/Edmonton')).toBeNull()
  expect(resolveLocalTime('2026-11-01T01:30', 'America/Edmonton')?.toISOString()).toBe('2026-11-01T07:30:00.000Z')
  expect(resolveLocalTime('2026-10-04T02:15', 'Australia/Lord_Howe')).toBeNull()
  expect(resolveLocalTime('2026-07-01T13:00', 'Europe/London')?.toISOString()).toBe('2026-07-01T12:00:00.000Z')
  expect(resolveLocalTime('2026-02-30T12:00', 'UTC')).toBeNull()
  expect(resolveLocalTime('', 'UTC')).toBeNull()
})

test('probability validation accepts the saved table and rejects malformed entries', () => {
  const rates = JSON.parse(readFileSync(new URL('../public/data/rates.json', import.meta.url), 'utf8'))
  expect(parseRates(rates)).toEqual(rates)
  for (const invalid of [null, {}, [], rates.slice(1), rates.map(() => null),
    rates.map((r) => ({ ...r, success: NaN })), rates.map((r) => ({ ...r, recover: 0.5 })),
    rates.map((r) => ({ ...r, maintain: 5 }))]) {
    expect(() => parseRates(invalid)).toThrow('Invalid probability table')
  }
})
