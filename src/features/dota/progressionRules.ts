import type { Ability, Hero } from './model'

// Valve 7.40 separated talent points: https://www.dota2.com/patches/7.40.
// Keep global progression policy here; ability caps and unlocks come from the snapshot.
export const progressionRules = {
  reviewedSince: '7.40',
  talentTiers: [10, 15, 20, 25],
  secondTalentLevels: [27, 28, 29, 30],
  attributeMax: 7,
  attributeRequiredLevel: 2,
  attributeLevelInterval: 2,
} as const

type SkillMetadata = Pick<Ability, 'maxLevel' | 'requiredLevel' | 'levelsBetweenUpgrades' | 'innate' | 'grantedByScepter' | 'grantedByShard' | 'behavior'>

export function availableSkillRank(ability: SkillMetadata, level: number): number {
  return Math.max(0, Math.min(ability.maxLevel ?? 4,
    1 + Math.floor((level - (ability.requiredLevel ?? 1)) / Math.max(1, ability.levelsBetweenUpgrades ?? 2))))
}

export function countsSkillPoint(ability: SkillMetadata): boolean {
  return !ability.innate && !ability.grantedByScepter && !ability.grantedByShard && !/NOT_LEARNABLE/.test(ability.behavior ?? '')
}

/** Linked buttons share ranks, including one-way links and chains (Kez's stances). */
export function skillPointGroup(hero: Hero, key: string): string {
  const members = new Set([key])
  let changed = true
  while (changed) {
    changed = false
    for (const ability of hero.abilities) {
      if (!ability.linkedAbility || !hero.abilities.some(a => a.key === ability.linkedAbility)) continue
      if (members.has(ability.key) || members.has(ability.linkedAbility)) {
        if (!members.has(ability.key) || !members.has(ability.linkedAbility)) changed = true
        members.add(ability.key); members.add(ability.linkedAbility)
      }
    }
  }
  return [...members].sort().join('/')
}

export function normalSkillPoints(hero: Hero, level: number): number {
  const invoke = hero.abilities.find(ability => ability.key === 'invoker_invoke')
  const bonus = invoke ? ['first_ability_level', 'second_ability_level', 'third_ability_level']
    .filter(field => level >= (invoke.values[field]?.[0] ?? Infinity)).length : 0
  return level + bonus
}

const standardCapacity = (level: number) => 3 * availableSkillRank({ maxLevel: 4 }, level)
  + availableSkillRank({ maxLevel: 3, requiredLevel: 6, levelsBetweenUpgrades: 6 }, level)
const standardAttributes = (level: number) => Math.min(progressionRules.attributeMax, Math.max(0, level - standardCapacity(level)))
export const standardAutomaticAttributeLevels = Array.from({ length: 30 }, (_, index) => index + 1)
  .filter(level => standardAttributes(level) > standardAttributes(level - 1))
