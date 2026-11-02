/** Refresh one poison without postponing its next tick. A new application after expiry starts a new phase. */
export function attackPoison(duration: number, schedule: (time: number, run: () => void) => void, tick: () => void) {
  let until = -Infinity, generation = 0
  function queue(time: number, token: number) {
    schedule(time, () => {
      if (token !== generation || time > until + 1e-9) return
      tick()
      queue(time + 1, token)
    })
  }
  return (time: number) => {
    if (duration <= 0) return
    const fresh = time > until + 1e-9
    until = time + duration
    if (fresh) queue(time + 1, ++generation)
  }
}
