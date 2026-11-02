import { createHeroContext, heroControls, rankLimit } from './heroEngine'
import { heroSpentAttributePoints } from './attributeSkills'
import { countsSkillPoint, normalSkillPoints, skillPointGroup } from './progressionRules'
import { orderedSkillKeys } from './skillOrder'
import { heroSpells } from './spells'
import type { Hero, Item, Settings } from './model'
import type { BurstSettings } from './burst'
import type { SpellSpec } from './spells/types'

export function spellOwned(hero: Hero, spec: SpellSpec, settings: Settings, items: Item[]) {
  const ability = hero.abilities.find(a => a.key === spec.key)
  if (!ability) return false
  const requires = spec.requires ?? (ability?.grantedByScepter ? 'scepter' : ability?.grantedByShard ? 'shard' : undefined)
  return !requires || (requires === 'scepter' ? settings.scepterBlessing || items.some(i => i.key === 'ultimate_scepter') : settings.shard || items.some(i => i.key === 'aghanims_shard'))
}
export function spellOrder(hero: Hero, burst: BurstSettings) {
  const specs = (heroSpells[hero.key] ?? []).filter(spec => hero.abilities.some(a => a.key === spec.key))
  return orderedSkillKeys(hero, specs.map(s => s.key), burst.order).flatMap(key => specs.filter(s => s.key === key))
}
export function spellSupportRanks(hero: Hero): SpellSpec[] {
  const specs = (heroSpells[hero.key] ?? []).filter(spec => hero.abilities.some(a => a.key === spec.key))
  return [...new Set(specs.flatMap(s => s.supportRanks ?? []))].filter(key => hero.abilities.some(a => a.key === key) && !specs.some(s => (s.rankAbility ?? s.key) === key)).map(key => ({ key }))
}
export function spellEnabled(spec: SpellSpec, burst: BurstSettings) {
  return burst.disabled[spec.key] === undefined ? spec.defaultEnabled !== false : !burst.disabled[spec.key]
}
export function spellRankLimit(hero: Hero, spec: SpellSpec, level: number) {
  const ability = hero.abilities.find(a => a.key === (spec.rankAbility ?? spec.key))
  if (!ability) return 0
  if (ability?.grantedByScepter || ability?.grantedByShard || ability?.innate || /NOT_LEARNABLE/.test(ability?.behavior ?? '')) return 1
  return rankLimit(hero, spec.rankAbility ?? spec.key, level)
}

/** Reserve local attack skill ranks, then allocate remaining points to the spell combo. */
export function resolveSpellBuild(hero: Hero, settings: Settings, burst: BurstSettings, items: Item[] = []) {
  const specs = [...spellOrder(hero, burst), ...spellSupportRanks(hero)]
  const ctx = createHeroContext(hero, items, settings, [...hero.attributes])
  const controls = heroControls(hero)
  const rankKeys = new Set(specs.map(s => s.rankAbility ?? s.key))
  let remaining = normalSkillPoints(hero, settings.level) - heroSpentAttributePoints(hero, settings.level, settings.attributePoints)
  const counted = new Map<string, number>()
  const ranks: Record<string, number> = {}
  const state = { ...settings.heroState }
  const reserve = (key: string, rank: number) => {
    const ability = hero.abilities.find(a => a.key === key)
    const group = skillPointGroup(hero, key)
    if (ability && countsSkillPoint(ability)) {
      const spent = counted.get(group) ?? 0
      remaining -= Math.max(0, rank - spent); counted.set(group, Math.max(rank, spent))
    }
  }
  const locals = controls.filter(c => c.type === 'rank' && !rankKeys.has(c.ability ?? c.key))
  for (const control of locals.filter(c => state[c.key] !== undefined)) reserve(control.ability ?? control.key, ctx.rank(control.ability ?? control.key))
  if (hero.key === 'windrunner') reserve('windrunner_focusfire', Math.min(settings.focusFire, rankLimit(hero, 'windrunner_focusfire', settings.level)))
  for (const spec of specs) {
    const key = spec.rankAbility ?? spec.key
    const control = controls.find(c => c.type === 'rank' && (c.ability ?? c.key) === key)
    const explicit = burst.ranks[spec.key] ?? burst.ranks[key] ?? state[control?.key ?? key]
    const ability = hero.abilities.find(a => a.key === key)
    if (ability?.innate || ability?.grantedByShard || ability?.grantedByScepter || /NOT_LEARNABLE/.test(ability?.behavior ?? '')) ranks[key] = 1
    else if (typeof explicit === 'number') { ranks[key] = Math.max(0, Math.min(spellRankLimit(hero, spec, settings.level), explicit)); reserve(key, ranks[key]) }
  }
  const overBudget = remaining < 0
  for (const control of locals.filter(c => state[c.key] === undefined)) {
    const key = control.ability ?? control.key
    const rank = Math.max(0, Math.min(remaining, ctx.rank(key)))
    state[control.key] = rank; reserve(key, rank)
  }
  for (const spec of [...specs].sort((a, b) => Number(hero.abilities.find(x => x.key === (b.rankAbility ?? b.key))?.type === 1) - Number(hero.abilities.find(x => x.key === (a.rankAbility ?? a.key))?.type === 1))) {
    const key = spec.rankAbility ?? spec.key
    if (ranks[key] === undefined) { ranks[key] = Math.max(0, Math.min(remaining, spellRankLimit(hero, spec, settings.level))); reserve(key, ranks[key]) }
  }
  for (const [key, rank] of Object.entries(ranks)) {
    state[controls.find(c => c.type === 'rank' && (c.ability ?? c.key) === key)?.key ?? key] = rank
  }
  return { settings: { ...settings, heroState: state }, ranks: Object.fromEntries(specs.map(s => [s.key, ranks[s.rankAbility ?? s.key] ?? 0])), overBudget }
}
