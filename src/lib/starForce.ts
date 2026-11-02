export interface RateEntry {
  success: number
  maintain: number
  destruction: number
  recover: number
}

export function pauseSimulation(delay: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve()
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', finish)
      resolve()
    }
    const timer = setTimeout(finish, delay)
    signal.addEventListener('abort', finish, { once: true })
  })
}

export function parseRates(data: unknown): RateEntry[] {
  if (!Array.isArray(data) || data.length !== 30) throw new Error('Invalid probability table.')
  return data.map((entry: unknown) => {
    if (typeof entry !== 'object' || entry === null) throw new Error('Invalid probability table.')
    const { success, maintain, destruction, recover } = entry as Record<string, unknown>
    if (typeof success !== 'number' || !Number.isFinite(success) || success < 0 || success > 1 ||
        typeof maintain !== 'number' || !Number.isFinite(maintain) || maintain < 0 || maintain > 1 ||
        typeof destruction !== 'number' || !Number.isFinite(destruction) || destruction < 0 || destruction > 1 ||
        typeof recover !== 'number' || !Number.isInteger(recover) || recover < 0 || recover > 29 ||
        Math.abs(success + maintain + destruction - 1) > 0.000001) {
      throw new Error('Invalid probability table.')
    }
    return { success, maintain, destruction, recover }
  })
}
