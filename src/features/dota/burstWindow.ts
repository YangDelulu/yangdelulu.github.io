export interface BurstActionTiming { impact?: number }

/** Reserve the next hundredth so the final direct impact fits an exclusive cutoff. */
export function recommendedBurstWindow(actions: BurstActionTiming[]): { window: number; reason: string } {
  if (!actions.length) return { window: 3, reason: 'No spells selected · 3s default' }
  if (actions.some(action => action.impact === undefined || !Number.isFinite(action.impact))) {
    return { window: 3, reason: 'Combo timing unavailable · 3s default' }
  }
  const lastImpact = Math.max(...actions.map(action => action.impact!))
  return { window: Math.max(0.1, (Math.floor(lastImpact * 100 + 1e-7) + 1) / 100), reason: 'Time for the selected combo to land' }
}
