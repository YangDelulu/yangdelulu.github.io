import type { Item } from './model'

/** Reviewed stacking rules and sources: MECHANICS.md. Inventory is acquisition ordered. */
export function attackItemProcs(items: Item[]) {
  let pierceDamage = 0
  let hasMkb = false
  let lightning: Item | undefined
  // These passives have one rank; balance values come from the active snapshot.
  const field = (item: Item, key: string) => item.values[key]?.[0] ?? 0
  for (const item of items) {
    if (item.key === 'monkey_king_bar' && hasMkb) continue
    if (item.key === 'monkey_king_bar' || item.key === 'javelin') {
      pierceDamage += field(item, 'bonus_chance') / 100 * field(item, 'bonus_chance_damage')
      if (item.key === 'monkey_king_bar') hasMkb = true
    }
    if (item.key === 'bloodthorn') pierceDamage += field(item, 'proc_chance') / 100 * field(item, 'passive_proc_damage')
    if (!lightning && (item.key === 'maelstrom' || item.key === 'mjollnir')) lightning = item
  }
  const lightningDamage = lightning ? field(lightning, 'chain_chance') / 100 * field(lightning, 'chain_damage') : 0
  return { damagePerAttack: pierceDamage + lightningDamage, pierceDamage, lightning }
}

/** Uniform attack cadence: blocked attacks do not roll or advance PRD (MECHANICS.md). */
export function cooldownProcRate(attacksPerSecond: number, chance: number, cooldown: number): number {
  const probability = Math.max(0, Math.min(1, chance))
  if (attacksPerSecond <= 0 || probability === 0) return 0
  const blockedAttacks = Math.max(0, Math.ceil(Math.max(0, cooldown) * attacksPerSecond - 1e-9) - 1)
  // Each renewal needs 1/p eligible attacks on average, plus the blocked attacks.
  return attacksPerSecond / (blockedAttacks + 1 / probability)
}
