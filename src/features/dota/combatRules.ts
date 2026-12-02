type CombatRules = { baseHeroHealth: number; healthPerStrength: number; focusFireItemPotency?: number; flameCloakFillsStacks?: boolean; mageSlayerPhysical?: boolean }

const legacy = { baseHeroHealth: 120, healthPerStrength: 22, flameCloakFillsStacks: true } as const
const patch742 = { baseHeroHealth: 200, healthPerStrength: 20, focusFireItemPotency: 0.75, mageSlayerPhysical: true } as const

/** Rules belong to the calculation snapshot, including when a hero uses an archive. */
export function combatRules(patch?: string): CombatRules {
  const version = /^(\d+)\.(\d+)[a-z]*$/.exec(patch ?? '')
  if (!version) return legacy
  const major = Number(version[1]), minor = Number(version[2])
  return major > 7 || (major === 7 && minor >= 42) ? patch742 : legacy
}
