import type { Hero } from './model'
import { availableSkillRank, countsSkillPoint, normalSkillPoints, progressionRules, skillPointGroup, standardAutomaticAttributeLevels } from './progressionRules'

type SkillMetadata = { maxLevel?: number; requiredLevel?: number; levelsBetweenUpgrades?: number; innate?: boolean; grantedByScepter?: boolean; grantedByShard?: boolean; behavior?: string; linkedAbility?: string }

export function heroAttributePointLimit(hero: Hero, level: number): number {
  const skill = (hero as Hero & { attributeSkill?: SkillMetadata }).attributeSkill
  return Math.min(skill?.maxLevel ?? progressionRules.attributeMax, Math.max(0,
    1 + Math.floor((level - (skill?.requiredLevel ?? progressionRules.attributeRequiredLevel)) / (skill?.levelsBetweenUpgrades ?? progressionRules.attributeLevelInterval))))
}

export function heroAutomaticAttributePoints(hero: Hero, level: number): number {
  // Count learnable slots, merging paired buttons that share one skill point.
  const groups = new Map<string, number>()
  for (const ability of hero.abilities) {
    const meta = ability as typeof ability & SkillMetadata
    if (!countsSkillPoint(meta) || /HIDDEN/.test(meta.behavior ?? '')) continue
    const key = skillPointGroup(hero, ability.key)
    groups.set(key, Math.max(groups.get(key) ?? 0, availableSkillRank(meta, level)))
  }
  if (!groups.size) return standardAutomaticAttributeLevels.filter(unlock => level >= unlock).length
  const abilityCapacity = [...groups.values()].reduce((sum, capacity) => sum + capacity, 0)
  return Math.min(heroAttributePointLimit(hero, level), Math.max(0, normalSkillPoints(hero, level) - abilityCapacity))
}

export function heroSpentAttributePoints(hero: Hero, level: number, selected: number): number {
  return Math.min(heroAttributePointLimit(hero, level), Math.max(heroAutomaticAttributePoints(hero, level), selected))
}
