import type { Item } from './model'

export function effectSignature(item: Pick<Item, 'values' | 'description' | 'notes'>): string {
  const text = `${Object.keys(item.values).sort().join('|')}\n${item.description}\n${(item.notes ?? []).join('\n')}`
  let hash = 2166136261
  for (const character of text) hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 16777619) >>> 0
  return hash.toString(16).padStart(8, '0')
}
