import type { Hero } from './model'

export function talentLabel(hero: Hero, key: string): string {
  const talent = hero.talents.find(entry => entry.key === key)
  if (!talent) return key.replaceAll('_', ' ')
  return talent.name.replace(/\{s:([^}]+)\}/g, (_, token: string) => {
    const field = token.replace(/^bonus_/, '')
    const own = talent.values[token]?.[0] ?? talent.values[field]?.[0] ?? talent.values.value?.[0]
    const linked = hero.abilities.flatMap(ability => ability.bonuses[field] ?? []).find(bonus => bonus.name === key)
    const value = own ?? linked?.value
    return value === undefined ? '—' : Math.abs(value).toLocaleString(undefined, { maximumFractionDigits: 2 })
  }).replace(/<[^>]*>/g, '').replaceAll('%%', '%')
}
