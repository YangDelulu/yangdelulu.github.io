import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { calculate, defaults, purchasePlan, rankPurchases } from '../src/features/dota/model.ts'
import { burstDefaults, calculateBurst, linaSpells } from '../src/features/dota/burst.ts'

const snapshot = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const hero = key => snapshot.heroes.find(h => h.key === key)
const item = key => snapshot.items.find(i => i.key === key)
const settings = { ...defaults, armor: 0, resistance: 0 }
const noLinaSpells = Object.fromEntries(linaSpells.map(key => [key, true]))

// Independent 7.41f examples: Pierce 56 / 15 / 24; lightning 27.5 / 45 per attack.
for (const [name, keys, expected] of [
  ['all three requested proc items together', ['mjollnir', 'monkey_king_bar', 'bloodthorn'], 125],
  ['duplicate Javelins', ['javelin', 'javelin'], 30],
  ['duplicate Bloodthorns', ['bloodthorn', 'bloodthorn'], 48],
  ['duplicate MKBs', ['monkey_king_bar', 'monkey_king_bar'], 56],
  ['MKB plus duplicate Javelins', ['monkey_king_bar', 'javelin', 'javelin'], 86],
  ['older Maelstrom suppresses Mjollnir', ['maelstrom', 'mjollnir'], 27.5],
  ['older Mjollnir suppresses Maelstrom', ['mjollnir', 'maelstrom'], 45],
  ['duplicate lightning', ['mjollnir', 'mjollnir'], 45],
]) {
  test(name + ' uses the same passive expectation in DPS and Lina burst', () => {
    const items = keys.map(item)
    const stats = calculate(hero('lina'), items, settings)
    expect(stats.warnings).toEqual([])
    expect(stats.magical / stats.attacksPerSecond).toBeCloseTo(expected, 10)
    const burst = calculateBurst(hero('lina'), items, settings, { ...burstDefaults, window: 3, distance: 0, disabled: noLinaSpells })
    expect(burst.attackCount).toBeGreaterThan(0)
    expect(burst.items).toBeCloseTo(expected * burst.attackCount, 10)
    if (keys.includes('bloodthorn')) expect(burst.warnings.join(' ')).toMatch(/Soul Rend/)
    else expect(burst.warnings).toEqual([])
  })
}

test('shared proc rules reach the generic hero burst engine', () => {
  const items = ['maelstrom', 'mjollnir', 'monkey_king_bar', 'javelin', 'javelin'].map(item)
  const windranger = hero('windrunner')
  const stats = calculate(windranger, items, settings)
  const burst = calculateBurst(windranger, items, settings, {
    ...burstDefaults, window: 3, distance: 0,
    disabled: Object.fromEntries(windranger.abilities.map(a => [a.key, true])),
  })
  expect(burst.warnings).toEqual([])
  expect(burst.attackCount).toBeGreaterThan(0)
  expect(stats.magical / stats.attacksPerSecond).toBeCloseTo(27.5 + 56 + 30, 10)
  expect(burst.attacks).toBeCloseTo((stats.attackDamage * stats.critMultiplier + 27.5 + 56 + 30) * burst.attackCount, 10)
})

test('verified combinations can rank and upgrades preserve older surviving lightning priority', () => {
  const items = ['monkey_king_bar', 'bloodthorn'].map(item)
  expect(rankPurchases(hero('lina'), items, settings, snapshot.items).some(p => p.item.key === 'mjollnir')).toBe(true)
  const plan = purchasePlan(item('mjollnir'), [item('maelstrom'), item('maelstrom')], snapshot.items)
  expect(plan.consumed.map(i => i.key)).toEqual(['maelstrom'])
  expect(plan.inventory.map(i => i.key)).toEqual(['maelstrom', 'mjollnir'])
  const result = calculate(hero('lina'), plan.inventory, settings)
  expect(result.magical / result.attacksPerSecond).toBeCloseTo(27.5)
})

test('snapshot balance changes propagate and fast regular lightning can rank', () => {
  const stronger = { ...item('javelin'), values: { ...item('javelin').values, bonus_chance_damage: [100] } }
  const result = calculate(hero('lina'), [stronger, stronger], settings)
  expect(result.warnings).toEqual([])
  expect(result.magical / result.attacksPerSecond).toBeCloseTo(50)
  const fast = { ...settings, level: 30, consumedMoon: true, heroState: { alchemist_chemical_rage: 3 } }
  const items = ['mjollnir', 'moon_shard', 'moon_shard', 'moon_shard'].map(item)
  const lightning = calculate(hero('alchemist'), items, fast)
  expect(lightning.warnings).toEqual([])
  expect(lightning.attacksPerSecond).toBe(7)
  expect(lightning.magical).toBeCloseTo(1.4 * 180)
  expect(lightning.burstWarnings.join(' ')).toMatch(/short-window proc timing/)
  expect(rankPurchases(hero('alchemist'), items, fast, snapshot.items).length).toBeGreaterThan(0)
})
