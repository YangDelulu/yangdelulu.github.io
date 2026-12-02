import type { Item } from './model'

// Valve's 7.42 notes name the individual fields that scale with attack Item Potency.
const potencyFields: Readonly<Record<string, string>> = {
  blight_stone: 'corruption_armor',
  desolator: 'corruption_armor',
  diffusal_blade: 'feedback_mana_burn',
  disperser: 'feedback_mana_burn',
  maelstrom: 'chain_chance',
  mjollnir: 'chain_chance',
  monkey_king_bar: 'bonus_chance',
}

export function onHitValue(item: Item, field: string, potency = 1) {
  return (item.values[field]?.[0] ?? 0) * (potencyFields[item.key] === field ? potency : 1)
}

/** Reviewed stacking rules and sources: MECHANICS.md. Inventory is acquisition ordered. */
export function attackItemProcs(items: Item[], potency = 1) {
  let pierceDamage = 0
  let hasMkb = false
  let lightning: Item | undefined
  // These passives have one rank; balance values come from the active snapshot.
  const chance = (item: Item, key: string) => Math.max(0, Math.min(1, onHitValue(item, key, potency) / 100))
  for (const item of items) {
    if (item.key === 'monkey_king_bar' && hasMkb) continue
    if (item.key === 'monkey_king_bar' || item.key === 'javelin') {
      pierceDamage += chance(item, 'bonus_chance') * onHitValue(item, 'bonus_chance_damage')
      if (item.key === 'monkey_king_bar') hasMkb = true
    }
    if (item.key === 'bloodthorn') pierceDamage += chance(item, 'proc_chance') * onHitValue(item, 'passive_proc_damage')
    if (!lightning && (item.key === 'maelstrom' || item.key === 'mjollnir')) lightning = item
  }
  const lightningDamage = lightning ? chance(lightning, 'chain_chance') * onHitValue(lightning, 'chain_damage') : 0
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
