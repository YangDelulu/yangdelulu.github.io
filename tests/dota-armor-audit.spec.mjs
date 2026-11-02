import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { armorMultiplier, calculate, defaults, rankPurchases } from '../src/features/dota/model.ts'

const data = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const hero = key => data.heroes.find(h => h.key === key)
const item = key => data.items.find(i => i.key === key)
const settings = { ...defaults, level: 18, armor: 16, resistance: 33, fierySoul: 4 }
const calc = (keys, options = settings, key = 'lina') => calculate(hero(key), keys.map(item), options)
const ranked = (options = settings, inventory = ['power_treads'], key = 'lina') => rankPurchases(hero(key), inventory.map(item), options, data.items)

test('armor uses signed damage multipliers rather than treating reduction as flat percent damage', () => {
  for (const [armor, factor] of [[-10, 1.375], [0, 1], [6, 1 / 1.36], [10, 0.625], [16, 1 / 1.96], [25, 0.4], [40, 1 / 3.4]]) {
    expect(armorMultiplier(armor)).toBeCloseTo(factor, 12)
  }
  expect(armorMultiplier(10) / armorMultiplier(16)).toBeCloseTo(1.225)
  expect(armorMultiplier(34) / armorMultiplier(40)).toBeCloseTo(1.1184210526)
})

test('Lina Desolator and Daedalus match independent snapshot-based arithmetic', () => {
  // Level 18, three automatic attribute points, AGI Treads, seven rank-four Fiery Soul stacks.
  const damage = (21 + 29) / 2 + (28 + 17 * 4) + 6
  const rate = (100 + 21 + 17 * 2.4 + 6 + 10 + 25 + 7 * 28) / 160
  const baseline = damage * rate / 1.96
  expect(calc(['power_treads']).dps).toBeCloseTo(baseline, 10)
  const desolator = (damage + 55 + 12) * rate / 1.6
  const daedalus = (damage + 88) * (0.7 + 0.3 * 2.25) * rate / 1.96
  expect(calc(['power_treads', 'desolator']).dps).toBeCloseTo(desolator, 10)
  expect(calc(['power_treads', 'greater_crit']).dps).toBeCloseTo(daedalus, 10)
  const purchases = ranked()
  expect(purchases.find(p => p.item.key === 'desolator').efficiency).toBeCloseTo((desolator - baseline) / 3.5, 10)
  expect(purchases.find(p => p.item.key === 'greater_crit').efficiency).toBeCloseTo((daedalus - baseline) / 5.2, 10)
  expect((daedalus - baseline) / 5.2).toBeGreaterThan((desolator - baseline) / 3.5)
  const fresh = calc(['power_treads', 'desolator'], { ...settings, itemStates: { desolator: { desolatorDamage: 0 } } })
  expect(fresh.dps).toBeCloseTo((damage + 55) * rate / 1.6, 10)
})

test('attack speed alone scales Desolator and critical-item marginal damage equally', () => {
  const slow = { ...settings, fierySoul: 0 }
  const ratio = calc(['power_treads']).attacksPerSecond / calc(['power_treads'], slow).attacksPerSecond
  for (const key of ['desolator', 'greater_crit', 'lesser_crit']) {
    const fastPurchase = ranked().find(p => p.item.key === key)
    const slowPurchase = ranked(slow).find(p => p.item.key === key)
    expect(fastPurchase.efficiency / slowPurchase.efficiency).toBeCloseTo(ratio, 10)
  }
})

test('Lina and Windranger rankings cross over as target armor rises', () => {
  for (const [key, buffs] of [['lina', { fierySoul: 4 }], ['windrunner', { focusFire: 3 }]]) {
    const low = ranked({ ...defaults, level: 18, resistance: 33, armor: 10, ...buffs }, ['power_treads'], key)
    const high = ranked({ ...defaults, level: 18, resistance: 33, armor: 25, ...buffs }, ['power_treads'], key)
    const efficiency = (purchases, itemKey) => purchases.find(p => p.item.key === itemKey).efficiency
    expect(efficiency(low, 'desolator')).toBeGreaterThan(efficiency(low, 'greater_crit'))
    expect(efficiency(high, 'desolator')).toBeLessThan(efficiency(high, 'greater_crit'))
    expect(efficiency(high, 'desolator')).toBeLessThan(efficiency(high, 'monkey_king_bar'))
  }
})

test('PA intrinsic crit wins overlapping rolls; Desolator amplifies that physical damage only', () => {
  const options = { ...defaults, level: 18, armor: 16, resistance: 33, heroState: { phantom_assassin_phantom_strike: 4, pa_strike_on: true } }
  const base = calc(['power_treads'], options, 'phantom_assassin')
  const deso = calc(['power_treads', 'desolator'], options, 'phantom_assassin')
  const daedalus = calc(['power_treads', 'greater_crit'], options, 'phantom_assassin')
  expect(base.critMultiplier).toBeCloseTo(0.17 * 4.5 + 0.83)
  expect(daedalus.critMultiplier).toBeCloseTo(0.17 * 4.5 + 0.83 * (0.3 * 2.25 + 0.7))
  expect(deso.physical).toBeCloseTo((base.attackDamage + 67) * base.critMultiplier * base.attacksPerSecond / 1.6)
  const withMkb = calc(['power_treads', 'monkey_king_bar'], options, 'phantom_assassin')
  const withBoth = calc(['power_treads', 'monkey_king_bar', 'desolator'], options, 'phantom_assassin')
  expect(withBoth.magical).toBeCloseTo(withMkb.magical)
})

test('Desolator upgrades credit components and only replace the existing Corruption reduction', () => {
  const inventory = ['power_treads', 'mithril_hammer', 'blight_stone']
  const before = calc(inventory)
  const purchase = ranked(settings, inventory).find(p => p.item.key === 'desolator')
  expect(before.effectiveArmor).toBe(14)
  expect(purchase.result.effectiveArmor).toBe(10)
  expect(purchase.consumed.map(i => i.key).sort()).toEqual(['blight_stone', 'mithril_hammer'])
  expect(purchase.cost).toBe(1600)
  expect(purchase.efficiency).toBeCloseTo((purchase.result.dps - before.dps) / 1.6)
  expect(calc(['power_treads', 'desolator', 'desolator']).effectiveArmor).toBe(10)
  expect(calc(['power_treads', 'desolator', 'orb_of_corrosion', 'assault']).effectiveArmor).toBe(5)
})
