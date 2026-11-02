// A deliberately broad opponent estimate, not measured match averages.
// Either level or equipped gold can advance the estimated game stage.
const stages = [
  { level: 1, gold: 0, armor: 3, resistance: 25, health: 600, mana: 300 },
  { level: 6, gold: 1500, armor: 6, resistance: 27, health: 1000, mana: 500 },
  { level: 12, gold: 5000, armor: 10, resistance: 30, health: 1600, mana: 750 },
  { level: 18, gold: 10000, armor: 16, resistance: 33, health: 2300, mana: 1000 },
  { level: 25, gold: 20000, armor: 23, resistance: 36, health: 3200, mana: 1400 },
  { level: 30, gold: 30000, armor: 28, resistance: 40, health: 4000, mana: 1800 },
]

export interface TargetDefenses { armor: number; resistance: number }

function pool(maximumInput: number, percentInput: number, fallback: number, minimum: number) {
  const maximum = Number.isFinite(maximumInput) ? Math.max(minimum, Math.min(100000, maximumInput)) : fallback
  const percent = Number.isFinite(percentInput) ? Math.max(0, Math.min(100, percentInput)) : 100
  const current = maximum * percent / 100
  return { maximum, current, missing: maximum - current }
}

export function targetHealth(settings: { targetHealth: number; targetHealthPercent: number }) {
  return pool(settings.targetHealth, settings.targetHealthPercent, 2000, 1)
}

export function targetMana(settings: { targetMana: number; targetManaPercent: number; replenishingMana: boolean }) {
  return pool(settings.targetMana, settings.replenishingMana ? settings.targetManaPercent : 0, 1000, 0)
}

export function recommendedTarget(level: number, gold: number): TargetDefenses & { health: number; mana: number; stage: string } {
  function progress(value: number, field: 'level' | 'gold') {
    for (let index = 1; index < stages.length; index++) {
      if (value < stages[index][field]) {
        const lower = stages[index - 1][field]
        return index - 1 + Math.max(0, (value - lower) / (stages[index][field] - lower))
      }
    }
    return stages.length - 1
  }
  const stage = Math.max(progress(level, 'level'), progress(gold, 'gold'))
  const lower = stages[Math.floor(stage)]
  const upper = stages[Math.min(stages.length - 1, Math.floor(stage) + 1)]
  const fraction = stage % 1
  return {
    armor: Math.round((lower.armor + (upper.armor - lower.armor) * fraction) * 2) / 2,
    resistance: Math.round(lower.resistance + (upper.resistance - lower.resistance) * fraction),
    health: Math.round((lower.health + (upper.health - lower.health) * fraction) / 50) * 50,
    mana: Math.round((lower.mana + (upper.mana - lower.mana) * fraction) / 25) * 25,
    stage: stage < 1 ? 'Lane' : stage < 2 ? 'Early game' : stage < 3.5 ? 'Mid game' : 'Late game',
  }
}
