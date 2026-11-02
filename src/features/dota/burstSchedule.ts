export interface BurstAction {
  key: string
  castTime: number
  cooldown: number
  channel?: number
  charges?: number
  chargeRestore?: number
}
export interface BurstCast { key: string; start: number; release: number; end?: number }

/** Finish the opening combo, then cast ready actions in the same priority order. */
export function scheduleBurstCasts(actions: BurstAction[], window: number): BurstCast[] {
  const casts: BurstCast[] = []
  const ready = actions.map(() => 0)
  const stock = actions.map(a => Math.max(1, Math.floor(a.charges ?? 1)))
  const restores = actions.map(() => [] as number[])
  let time = 0
  const chargeReady = (index: number) => {
    const action = actions[index]
    if (action.charges === undefined) return ready[index]
    while (restores[index].length && restores[index][0] <= time + 1e-9) { restores[index].shift(); stock[index]++ }
    return Math.max(ready[index], stock[index] > 0 ? time : restores[index][0] ?? Infinity)
  }
  const cast = (index: number) => {
    const action = actions[index]
    const release = time + Math.max(0, action.castTime)
    const end = release + Math.max(0, action.channel ?? 0)
    casts.push({ key: action.key, start: time, release, ...(action.channel ? { end } : {}) })
    if (action.charges !== undefined) {
      stock[index]--
      const last = restores[index].at(-1) ?? release
      restores[index].push(Math.max(last, release) + (action.chargeRestore && action.chargeRestore > 0 ? action.chargeRestore : Infinity))
      ready[index] = release + Math.max(action.cooldown, 0.01)
    } else ready[index] = action.cooldown > 0 ? release + action.cooldown : Infinity
    time = end
  }
  for (let index = 0; index < actions.length && time < window - 1e-9; index++) cast(index)
  while (actions.length && time < window - 1e-9) {
    const available = actions.map((_, i) => chargeReady(i))
    time = Math.max(time, Math.min(...available))
    if (time >= window - 1e-9) break
    actions.forEach((_, i) => chargeReady(i))
    cast(available.findIndex(at => at <= time + 1e-9))
  }
  return casts
}
