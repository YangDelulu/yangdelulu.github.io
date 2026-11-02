import type { Ability, Hero } from './model'

// Mirror scripts/dota_update.py: generic_talent. Other contracts need an adapter review.
export function isGenericTalent(hero: Hero, talent: Ability): boolean {
  if (hero.key === 'lina' || hero.key === 'windrunner') return false
  if (!/^special_bonus_(?:attack_damage|attack_speed|spell_amplify|attack_base_damage|strength|agility|intelligence|all_stats|hp|mp)_\d+(?:_\d+)?$/.test(talent.key)) return false
  const amount = talent.values.value
  if (Object.keys(talent.values).length !== 1 || !amount || amount.length !== 1 || typeof amount[0] !== 'number' || !Number.isFinite(amount[0])) return false
  const standard = { maxLevel: 4, requiredLevel: 1, levelsBetweenUpgrades: 2, type: 2,
    behavior: 'DOTA_ABILITY_BEHAVIOR_PASSIVE', damageType: 0, cooldowns: [0], durations: [0], damages: [0, 0, 0, 0] }
  if (Object.entries(standard).some(([key, value]) => key in talent && JSON.stringify(talent[key as keyof Ability]) !== JSON.stringify(value))) return false
  const present = (value: unknown) => Array.isArray(value) ? value.length > 0 : value && typeof value === 'object' ? Object.keys(value).length > 0 : Boolean(value)
  if ([talent.bonuses, talent.shardValues, talent.scepterValues, talent.description, talent.notes,
    talent.scepterDescription, talent.shardDescription, talent.linkedAbility, talent.dependentOnAbility,
    talent.grantedByScepter, talent.grantedByShard, talent.hasScepter, talent.hasShard, talent.innate].some(present)) return false
  const raw = talent.rawValues ?? {}
  if (Object.keys(raw).some(key => key !== 'value')) return false
  let value = raw.value
  if (value && typeof value === 'object') {
    if (Array.isArray(value) || Object.keys(value).some(key => key !== 'value')) return false
    value = (value as { value?: unknown }).value
  }
  if (typeof value === 'string') {
    if (!/^[-+]?\d+(?:\.\d+)?$/.test(value.trim())) return false
    value = Number(value)
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) return false
  return !hero.abilities.some(ability => Object.values(ability.bonuses).some(bonuses => bonuses?.some(bonus => bonus.name === talent.key)))
}

// Keep balance numbers refreshable, but require review when the mechanic,
// upgrade operation, talent link, or source field structure changes.
function shape(value: unknown): unknown {
  if (typeof value === 'string') return value.trim().split(/\s+/).map(part => /^[+*/=-]?\d+(?:\.\d+)?%?$/.test(part) ? part.replace(/\d+(?:\.\d+)?/g, '#') : part).join(' ')
  if (Array.isArray(value)) return value.map(shape)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, child]) => [key, shape(child)]))
  return typeof value === 'number' ? '#' : value
}

function abilityStructure(ability: Ability) {
  return {
    key: ability.key, description: ability.description, notes: ability.notes,
    fields: shape(ability.values),
    shard: shape(ability.shardValues), scepter: shape(ability.scepterValues ?? {}),
    bonuses: Object.fromEntries(Object.entries(ability.bonuses).sort(([a], [b]) => a.localeCompare(b)).map(([key, bonuses]) => [key, bonuses?.map(bonus => ({ name: bonus.name, operation: bonus.operation }))])),
    raw: shape(ability.rawValues), type: ability.type, innate: ability.innate,
    grantedByScepter: ability.grantedByScepter, grantedByShard: ability.grantedByShard,
    hasScepter: ability.hasScepter, hasShard: ability.hasShard,
    scepterDescription: ability.scepterDescription, shardDescription: ability.shardDescription,
    linkedAbility: ability.linkedAbility, dependentOnAbility: ability.dependentOnAbility,
    behavior: ability.behavior, damageType: ability.damageType,
    maxLevel: ability.maxLevel, requiredLevel: ability.requiredLevel,
    levelsBetweenUpgrades: ability.levelsBetweenUpgrades,
    cooldowns: shape(ability.cooldowns), durations: shape(ability.durations), damages: shape(ability.damages),
  }
}

export function heroEffectSignature(hero: Hero): string {
  const extended = hero as Hero & { facets?: unknown[]; attributeSkill?: { key?: string; maxLevel?: number; requiredLevel?: number; rawValues?: Record<string, unknown> } }
  const legacy = hero.key === 'lina' || hero.key === 'windrunner'
  const talents = legacy ? hero.talents : hero.talents.filter(talent => !isGenericTalent(hero, talent)).sort((a, b) => a.key.localeCompare(b.key))
  const text = JSON.stringify({ version: 2, primary: hero.primary, ranged: hero.ranged,
    facets: extended.facets, attributeSkill: extended.attributeSkill && { ...extended.attributeSkill, rawValues: shape(extended.attributeSkill.rawValues) },
    abilities: hero.abilities.map(abilityStructure), talentCount: hero.talents.length,
    talents: talents.map((talent, index) => ({ ...abilityStructure(talent), ...(legacy ? { unlockLevel: (talent as Ability & { unlockLevel?: number }).unlockLevel ?? 10 + Math.floor(index / 2) * 5 } : {}) })),
  })
  let hash = 2166136261
  for (const character of text) hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 16777619) >>> 0
  return hash.toString(16).padStart(8, '0')
}
