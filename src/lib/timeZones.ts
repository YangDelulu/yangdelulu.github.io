const formatters = new Map<string, Intl.DateTimeFormat>()

// UTC fields on this Date represent wall-clock fields in the requested zone.
export function wallClock(instant: Date, timeZone: string): Date {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    })
    formatters.set(timeZone, formatter)
  }
  const parts = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, value]))
  return new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day),
    Number(parts.hour), Number(parts.minute), Number(parts.second)))
}

export function utcOffset(instant: Date, timeZone: string): number {
  return (wallClock(instant, timeZone).getTime() - Math.floor(instant.getTime() / 1000) * 1000) / 3600000
}

export function dateTimeInput(instant: Date, timeZone: string): string {
  return wallClock(instant, timeZone).toISOString().slice(0, 16)
}

export function resolveLocalTime(value: string, timeZone: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null
  const wall = new Date(`${value}:00Z`)
  if (!Number.isFinite(wall.getTime()) || wall.toISOString().slice(0, 16) !== value) return null

  // Check offsets on either side of a transition. Gaps have no match;
  // repeated times resolve to the earlier occurrence, independent of device zone.
  const offsets = new Set([-2, -1, 0, 1, 2].map((days) =>
    utcOffset(new Date(wall.getTime() + days * 86400000), timeZone)))
  const candidates = [...offsets].map((offset) => new Date(wall.getTime() - offset * 3600000))
    .filter((instant) => dateTimeInput(instant, timeZone) === value)
    .sort((a, b) => a.getTime() - b.getTime())
  return candidates[0] ?? null
}
