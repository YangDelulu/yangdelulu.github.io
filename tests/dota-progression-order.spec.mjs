import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { defaults } from '../src/features/dota/model.ts'
import { burstDefaults, linaRanks, linaSpellOrder } from '../src/features/dota/burst.ts'
import { heroAutomaticAttributePoints } from '../src/features/dota/attributeSkills.ts'
import { normalSkillPoints, skillPointGroup, standardAutomaticAttributeLevels } from '../src/features/dota/progressionRules.ts'
import { resolveSpellBuild, spellOrder } from '../src/features/dota/spellBuild.ts'
import { heroSpells } from '../src/features/dota/spells/index.ts'

const snapshot = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const hero = key => snapshot.heroes.find(h => h.key === key)

test('every hero defaults to Valve ability slot order, while explicit combo order survives', () => {
  expect(linaSpellOrder(hero('lina'), burstDefaults)).toEqual(['lina_dragon_slave', 'lina_light_strike_array', 'lina_laguna_blade'])
  for (const h of snapshot.heroes.filter(h => h.key !== 'lina')) {
    const keys = new Set(heroSpells[h.key].map(spec => spec.key))
    const expected = h.abilities.map(a => a.key).filter(key => keys.has(key))
    expect(spellOrder(h, burstDefaults).map(s => s.key), h.key).toEqual(expected)
    expect(spellOrder(h, { ...burstDefaults, order: [...expected].reverse() }).map(s => s.key), h.key).toEqual([...expected].reverse())
  }
  const changed = structuredClone(hero('lina'))
  changed.abilities.reverse()
  expect(linaSpellOrder(changed, burstDefaults)).toEqual(['lina_laguna_blade', 'lina_light_strike_array', 'lina_dragon_slave'])
  expect(linaSpellOrder(changed, { ...burstDefaults, order: ['removed_spell', 'lina_dragon_slave'] })).toEqual(['lina_dragon_slave', 'lina_laguna_blade', 'lina_light_strike_array'])
})

test('talent selections never spend Lina or roster ability points under the 7.40 progression rules', () => {
  const lina = hero('lina')
  for (const level of [10, 15, 20, 25, 30]) {
    const settings = { ...defaults, level, fierySoul: 4 }
    expect(linaRanks(lina, { ...settings, linaDamageTalent: true, linaSpeedTalent: true }, { ...burstDefaults, lsaTalent: true }).ranks)
      .toEqual(linaRanks(lina, settings, burstDefaults).ranks)
    for (const key of ['zuus', 'ogre_magi', 'windrunner', 'invoker', 'kez']) {
      const h = hero(key)
      const base = resolveSpellBuild(h, settings, burstDefaults)
      const selected = resolveSpellBuild(h, { ...settings, focusTalent: true, heroState: Object.fromEntries(h.talents.map(t => [t.key, true])) }, burstDefaults)
      expect(selected.ranks, `${key}/${level}`).toEqual(base.ranks)
      expect(selected.overBudget, `${key}/${level}`).toBe(base.overBudget)
    }
  }
})

test('automatic attributes use snapshot skill caps and linked groups, with independent talent points', () => {
  expect(standardAutomaticAttributeLevels).toEqual([15, 16, 17, 19, 20, 21, 22])
  expect(heroAutomaticAttributePoints(hero('lina'), 22)).toBe(7)
  expect(normalSkillPoints(hero('invoker'), 18)).toBe(21)
  expect(heroAutomaticAttributePoints(hero('invoker'), 21)).toBe(0)
  expect(heroAutomaticAttributePoints(hero('invoker'), 22)).toBe(1)
  expect(heroAutomaticAttributePoints(hero('invoker'), 28)).toBe(7)
  const kez = hero('kez')
  expect(skillPointGroup(kez, 'kez_shodo_sai')).toBe(skillPointGroup(kez, 'kez_kazurai_katana'))
  expect(heroAutomaticAttributePoints(kez, 18)).toBe(3)
  const patched = structuredClone(hero('lina'))
  patched.abilities.find(a => a.key === 'lina_dragon_slave').maxLevel = 5
  expect(heroAutomaticAttributePoints(patched, 15)).toBe(0)
  expect(heroAutomaticAttributePoints(patched, 22)).toBe(6)
})
