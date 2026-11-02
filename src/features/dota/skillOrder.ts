import type { Hero } from './model'

/** Valve's ability array follows the in-game slots; keep only explicit user reordering ahead of it. */
export function orderedSkillKeys(hero: Hero, available: readonly string[], preferred: readonly string[] = []): string[] {
  const known = new Set(available)
  return [...new Set([...preferred, ...hero.abilities.map(ability => ability.key)])]
    .filter(key => known.has(key) && hero.abilities.some(ability => ability.key === key))
}
