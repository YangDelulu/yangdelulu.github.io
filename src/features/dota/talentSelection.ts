import type { Hero, Settings } from './model'
import type { BurstSettings } from './burst'
import { talentLevel } from './heroEngine'

const linaAttack: Record<string, 'linaDamageTalent' | 'linaSpeedTalent' | 'linaCritTalent'> = {
  special_bonus_attack_damage_25: 'linaDamageTalent',
  special_bonus_attack_damage_30: 'linaDamageTalent',
  special_bonus_unique_lina_2: 'linaSpeedTalent',
  special_bonus_unique_lina_crit_debuff: 'linaCritTalent',
}
const linaSpells: Record<string, 'dragonCooldownTalent' | 'lagunaCooldownTalent' | 'lsaTalent' | 'burnTalent'> = {
  special_bonus_unique_lina_1: 'dragonCooldownTalent',
  special_bonus_unique_lina_6: 'lagunaCooldownTalent',
  special_bonus_unique_lina_3: 'lsaTalent',
  special_bonus_unique_lina_7: 'burnTalent',
}

export const secondTalentLevel = (tier: number) => 27 + (tier - 10) / 5

export function talentSelected(hero: Hero, settings: Settings, burst: BurstSettings, key: string): boolean {
  if (!hero.talents.some(t => t.key === key)) return false
  if (hero.key === 'lina' && linaAttack[key]) return settings[linaAttack[key]]
  if (hero.key === 'lina' && linaSpells[key]) return burst[linaSpells[key]]
  if (hero.key === 'windrunner' && key === 'special_bonus_unique_windranger_8') return settings.focusTalent
  return Boolean(settings.heroState?.[key])
}

export function setTalent(hero: Hero, settings: Settings, burst: BurstSettings, key: string, active: boolean) {
  if (hero.key === 'lina' && linaAttack[key]) return { settings: { ...settings, [linaAttack[key]]: active }, burst }
  if (hero.key === 'lina' && linaSpells[key]) return { settings, burst: { ...burst, [linaSpells[key]]: active } }
  if (hero.key === 'windrunner' && key === 'special_bonus_unique_windranger_8') return { settings: { ...settings, focusTalent: active }, burst }
  return { settings: { ...settings, heroState: { ...settings.heroState, [key]: active } }, burst }
}

export function selectTalent(hero: Hero, settings: Settings, burst: BurstSettings, key: string, active: boolean) {
  let next = setTalent(hero, settings, burst, key, active)
  const tier = talentLevel(hero, key)
  if (active && settings.level < secondTalentLevel(tier)) {
    for (const other of hero.talents.filter(t => t.key !== key && talentLevel(hero, t.key) === tier)) {
      next = setTalent(hero, next.settings, next.burst, other.key, false)
    }
  }
  return next
}

/** Keep one side when lowering the level below a tier's second-choice unlock. */
export function normalizeTalentChoices(hero: Hero, settings: Settings, burst: BurstSettings) {
  let next = { settings, burst }
  for (const tier of [10, 15, 20, 25]) {
    const selected = hero.talents.filter(t => talentLevel(hero, t.key) === tier && talentSelected(hero, next.settings, next.burst, t.key))
    if (settings.level < secondTalentLevel(tier)) {
      for (const talent of selected.slice(1)) next = setTalent(hero, next.settings, next.burst, talent.key, false)
    }
  }
  return next
}
