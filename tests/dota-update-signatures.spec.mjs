import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { heroEffectSignature, isGenericTalent } from '../src/features/dota/heroCoverage.ts'

const root = fileURLToPath(new URL('../', import.meta.url))
const snapshot = JSON.parse(readFileSync(new URL('../src/data/dota.json', import.meta.url), 'utf8'))
const coverage = JSON.parse(readFileSync(new URL('../src/features/dota/heroCoverage.json', import.meta.url), 'utf8'))
const hero = key => structuredClone(snapshot.heroes.find(h => h.key === key))
const signature = heroEffectSignature
const baseline = () => hero('axe')
const generic = h => h.talents.find(t => isGenericTalent(h, t))

test('all reviewed heroes use the migrated structural signature', () => {
  expect(coverage.signatureVersion).toBe(2)
  for (const h of snapshot.heroes) expect(signature(h), h.key).toBe(coverage.heroes[h.key])
})

test('raw scaling identifiers and operations require review', () => {
  const h = hero('invoker')
  h.abilities[0].rawValues.test = { value: '100 200', levelkey: 'exortlevel' }
  const changed = structuredClone(h)
  changed.abilities[0].rawValues.test.levelkey = 'quaslevel'
  expect(signature(changed)).not.toBe(signature(h))
  changed.abilities[0].rawValues.test = { value: '*100 *200', levelkey: 'exortlevel' }
  expect(signature(changed)).not.toBe(signature(h))
})

test('damage type, rank metadata, ownership and behavior remain strict', () => {
  const before = baseline()
  for (const [field, value] of Object.entries({
    damageType: 99, behavior: 'DOTA_ABILITY_BEHAVIOR_CHANNELLED', maxLevel: 99,
    requiredLevel: 99, levelsBetweenUpgrades: 99, type: 99, innate: true,
    grantedByScepter: true, grantedByShard: true, hasShard: true,
  })) {
    const changed = structuredClone(before)
    changed.abilities[0][field] = typeof value === 'boolean' ? !before.abilities[0][field] : value
    expect(signature(changed), field).not.toBe(signature(before))
  }
  for (const mutate of [
    h => { h.primary = 99 }, h => { h.ranged = !h.ranged },
    h => { h.facets = [{ name: 'new_facet' }] },
    h => { h.attributeSkill.requiredLevel += 1 },
  ]) {
    const changed = structuredClone(before)
    mutate(changed)
    expect(signature(changed)).not.toBe(signature(before))
  }
})

test('ordinary numeric magnitudes remain automatically refreshable', () => {
  const before = baseline()
  const after = structuredClone(before)
  const ability = after.abilities[0]
  ability.values = Object.fromEntries(Object.entries(ability.values).map(([key, values]) => [key, values.map(value => value + 10)]))
  ability.cooldowns = ability.cooldowns.map(value => value + 1)
  before.abilities[0].rawValues.test = { value: '100 200', special_bonus_scepter: '+20' }
  ability.rawValues.test = { value: '300 400', special_bonus_scepter: '+40' }
  expect(signature(after)).toBe(signature(before))
})

test('supported generic talent replacements and dynamic tier moves retain coverage', () => {
  const before = baseline()
  const after = structuredClone(before)
  const talent = generic(after)
  expect(talent).toBeDefined()
  talent.key = 'special_bonus_attack_speed_77'
  talent.name = '+77 Attack Speed'
  talent.values.value = [77]
  talent.rawValues = { value: { value: '77' } }
  after.talents.reverse()
  after.talents.forEach((entry, index) => { entry.unlockLevel = 10 + Math.floor(index / 2) * 5 })
  expect(signature(after)).toBe(signature(before))
  after.talents.pop()
  expect(signature(after)).not.toBe(signature(before))
})

test('exotic or linked generic-looking talents cannot silently bypass coverage', () => {
  const before = baseline()
  for (const mutate of [
    t => { t.rawValues.value = { value: '10', levelkey: 'exortlevel' } },
    t => { t.rawValues.value = 'exortlevel' },
    t => { t.description = 'Also applies a spell damage packet.' },
    t => { t.bonuses = { damage: [{ name: 'new_link', operation: 1, value: 10 }] } },
    t => { t.behavior = 'DOTA_ABILITY_BEHAVIOR_UNIT_TARGET' },
    t => { t.requiredLevel = 99 },
    t => { t.values.value = [1, 2] },
  ]) {
    const changed = structuredClone(before)
    const talent = generic(changed)
    mutate(talent)
    expect(isGenericTalent(changed, talent)).toBe(false)
    expect(signature(changed)).not.toBe(signature(before))
  }
  const linked = structuredClone(before)
  const talent = generic(linked)
  linked.abilities[0].bonuses.test = [{ name: talent.key, operation: 1, value: 10 }]
  expect(isGenericTalent(linked, talent)).toBe(false)
})

test('legacy Lina and Windranger retain talent identity and order bindings', () => {
  for (const key of ['lina', 'windrunner']) {
    const before = hero(key)
    const after = structuredClone(before)
    after.talents.reverse()
    expect(signature(after), key).not.toBe(signature(before))
    const changed = structuredClone(before)
    changed.talents[0].key += '_replacement'
    expect(signature(changed), key).not.toBe(signature(before))
  }
})

test('importer and runtime agree on safe generic talents', () => {
  const inputs = snapshot.heroes.map(h => ({ key: h.key, abilities: h.abilities, talents: h.talents }))
  const changed = baseline()
  generic(changed).rawValues.value = 'exortlevel'
  inputs.push(changed)
  const result = spawnSync('python3', ['-c', 'import json,sys;sys.path.insert(0,"scripts");from dota_update import generic_talent;print(json.dumps([[generic_talent(h,t) for t in h["talents"]] for h in json.load(sys.stdin)]))'], {
    cwd: root, input: JSON.stringify(inputs), encoding: 'utf8', maxBuffer: 4 * 1024 * 1024, timeout: 10000,
  })
  expect(result.status, result.stderr).toBe(0)
  expect(JSON.parse(result.stdout)).toEqual(inputs.map(h => h.talents.map(t => isGenericTalent(h, t))))
})
