import { useState, useMemo, useEffect } from 'react'
import PageNavigation from '../components/PageNavigation'
import { dateTimeInput, resolveLocalTime, utcOffset, wallClock } from '../lib/timeZones'
import { COLS, ROWS, landCells } from '../data/worldMap'
import './TimeZones.css'

interface City {
  name: string
  timeZone: string
  x: number // grid column (0-239)
  y: number // grid row (0-119)
}

const cities: City[] = [
  // Americas
  { name: 'Hawaii', timeZone: 'Pacific/Honolulu', x: 7, y: 61 },
  { name: 'Anchorage', timeZone: 'America/Anchorage', x: 13, y: 31 },
  { name: 'San Francisco', timeZone: 'America/Los_Angeles', x: 31, y: 51 },
  { name: 'Calgary', timeZone: 'America/Edmonton', x: 37, y: 40 },
  { name: 'Chicago', timeZone: 'America/Chicago', x: 54, y: 48 },
  { name: 'Toronto', timeZone: 'America/Toronto', x: 60, y: 46 },
  { name: 'Havana', timeZone: 'America/Havana', x: 61, y: 63 },
  { name: 'Mexico City', timeZone: 'America/Mexico_City', x: 47, y: 65 },
  { name: 'Caracas', timeZone: 'America/Caracas', x: 68, y: 72 },
  { name: 'Lima', timeZone: 'America/Lima', x: 62, y: 86 },
  { name: 'São Paulo', timeZone: 'America/Sao_Paulo', x: 82, y: 93 },
  { name: 'Buenos Aires', timeZone: 'America/Argentina/Buenos_Aires', x: 73, y: 102 },
  // Europe & Africa
  { name: 'London', timeZone: 'Europe/London', x: 112, y: 40 },
  { name: 'Madrid', timeZone: 'Europe/Madrid', x: 110, y: 50 },
  { name: 'Berlin', timeZone: 'Europe/Berlin', x: 120, y: 41 },
  { name: 'Stockholm', timeZone: 'Europe/Stockholm', x: 124, y: 33 },
  { name: 'Lagos', timeZone: 'Africa/Lagos', x: 114, y: 73 },
  { name: 'Cape Town', timeZone: 'Africa/Johannesburg', x: 126, y: 101 },
  { name: 'Cairo', timeZone: 'Africa/Cairo', x: 133, y: 58 },
  { name: 'Moscow', timeZone: 'Europe/Moscow', x: 138, y: 38 },
  { name: 'Nairobi', timeZone: 'Africa/Nairobi', x: 138, y: 78 },
  // Middle East & South Asia
  { name: 'Tehran', timeZone: 'Asia/Tehran', x: 147, y: 54 },
  { name: 'Kabul', timeZone: 'Asia/Kabul', x: 159, y: 53 },
  { name: 'Dubai', timeZone: 'Asia/Dubai', x: 149, y: 62 },
  { name: 'Mumbai', timeZone: 'Asia/Kolkata', x: 162, y: 65 },
  // Southeast & East Asia
  { name: 'Singapore', timeZone: 'Asia/Singapore', x: 181, y: 76 },
  { name: 'Manila', timeZone: 'Asia/Manila', x: 193, y: 71 },
  { name: 'Beijing', timeZone: 'Asia/Shanghai', x: 190, y: 50 },
  { name: 'Tokyo', timeZone: 'Asia/Tokyo', x: 206, y: 52 },
  // Oceania
  { name: 'Sydney', timeZone: 'Australia/Sydney', x: 213, y: 101 },
  { name: 'Auckland', timeZone: 'Pacific/Auckland', x: 229, y: 106 },
]

// Prefer the selected zone, then keep labels clear of nearby cities.
function mapLabels(homeZone: string) {
  const labels: City[] = []
  const home = cities.find(city => city.timeZone === homeZone)
  if (home) labels.push(home)
  for (const city of cities) {
    if (labels.every(other => Math.abs(other.x - city.x) >= 34 || Math.abs(other.y - city.y) >= 14)) {
      labels.push(city)
    }
  }
  return new Set(labels.map(city => city.timeZone))
}

function formatTime(date: Date): string {
  const h = date.getUTCHours()
  const m = date.getUTCMinutes().toString().padStart(2, '0')
  const ampm = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 || 12
  return `${h12}:${m} ${ampm}`
}

function isNight(date: Date): boolean {
  const h = date.getUTCHours()
  return h < 6 || h >= 20
}

export default function TimeZones() {
  const [deviceZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
  const [homeZone, setHomeZone] = useState(deviceZone)
  const [now, setNow] = useState(() => new Date())
  const [manualTime, setManualTime] = useState<string | null>(null)
  const live = manualTime === null
  const localTime = manualTime ?? dateTimeInput(now, homeZone)
  const instant = useMemo(() => live ? now : resolveLocalTime(localTime, homeZone), [live, now, localTime, homeZone])

  useEffect(() => {
    if (!live) return
    const timer = window.setTimeout(() => setNow(new Date()), 60000 - Date.now() % 60000)
    return () => window.clearTimeout(timer)
  }, [live, now])

  const zoneOptions = [...new Set([deviceZone, ...cities.map((city) => city.timeZone)])]
  const labels = useMemo(() => mapLabels(homeZone), [homeZone])
  const cityTimes = useMemo(() => instant ? cities.map((city) => ({
    ...city,
    time: wallClock(instant, city.timeZone),
    offset: utcOffset(instant, city.timeZone),
  })) : [], [instant])

  const formatOffset = (off: number) => {
    const sign = off >= 0 ? '+' : ''
    if (off % 1 === 0) return `UTC${sign}${off}`
    const h = Math.trunc(off)
    const m = Math.abs(off % 1) * 60
    return `UTC${sign}${h}:${m.toString().padStart(2, '0')}`
  }

  return (
    <main className="tool-page tz-page">
      <PageNavigation section="Small tools" />

      <h1 className="tz-title">World Clock</h1>
      <p className="tz-desc">Compare local times around the world. Choose a date to plan ahead or select Now to follow the clock.</p>

      {/* Controls */}
      <div className="tz-controls">
        <div className="tz-control">
          <label htmlFor="tz-home">Your timezone</label>
          <select
            id="tz-home"
            value={homeZone}
            onChange={(e) => {
              const zone = e.target.value
              if (!live && instant) setManualTime(dateTimeInput(instant, zone))
              setHomeZone(zone)
            }}
          >
            {zoneOptions.map((zone) => (
              <option key={zone} value={zone}>
                {cities.find((city) => city.timeZone === zone)?.name ?? zone.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="tz-control">
          <label htmlFor="tz-date">Date & time</label>
          <div className="tz-time-input">
            <input
              id="tz-date"
              type="datetime-local"
              value={localTime}
              onChange={(e) => setManualTime(e.target.value)}
              className="tz-date-input"
            />
          </div>
        </div>
        <button
          className="tz-now-btn"
          aria-pressed={live}
          onClick={() => { setNow(new Date()); setManualTime(null) }}
        >
          Now
        </button>
      </div>

      {!instant && <p className="tool-error" role="alert">Choose a valid date and time. Some local times do not exist when clocks move forward.</p>}
      <p className="tz-note">Daylight saving is included. Repeated times when clocks move back use the first occurrence.</p>

      {/* Map */}
      <div className="tz-map-container">
        <svg
          viewBox={`0 0 ${COLS} ${ROWS}`}
          aria-hidden="true"
          className="tz-map"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Ocean */}
          <rect x="0" y="0" width={COLS} height={ROWS} fill="#1a2332" />

          {/* Land pixels */}
          {landCells.map((cell) => (
            <rect key={cell.id} x={cell.x} y={cell.y} width={1} height={1} fill="#475569" />
          ))}

          {/* City markers as colored grid cells + labels */}
          {cityTimes.map((city) => {
            const time = city.time
            const night = isNight(time)
            const isHome = city.timeZone === homeZone
            const showLabel = labels.has(city.timeZone)
            const color = night ? '#818cf8' : '#facc15'
            const gx = city.x
            const gy = city.y
            return (
              <g key={city.name}>
                <title>{city.name} · {formatTime(time)}</title>
                <circle cx={gx + .5} cy={gy + .5} r={isHome ? 2 : 1.15} fill={color} stroke="#101829" strokeWidth=".4" />
                {showLabel && <text
                  x={Math.max(17, Math.min(COLS - 17, gx + .5))}
                  y={gy - 3}
                  textAnchor="middle"
                  className="tz-city-name"
                >
                  {city.name}
                </text>}
                {showLabel && <text
                  x={Math.max(17, Math.min(COLS - 17, gx + .5))}
                  y={gy + 6}
                  textAnchor="middle"
                  className={`tz-city-time ${night ? 'tz-city-time--night' : ''}`}
                >
                  {formatTime(time)}
                </text>}
              </g>
            )
          })}
        </svg>
      </div>

      {/* City list for mobile / detail */}

      <div className="tz-city-list">
        {cityTimes
          .slice()
          .sort((a, b) => a.offset - b.offset)
          .map((city) => {
            const time = city.time
            const night = isNight(time)
            const isHome = city.timeZone === homeZone
            const dateStr = time.toLocaleDateString(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric' })
            const showDate = time.toISOString().slice(0, 10) !== localTime.slice(0, 10)
            return (
              <div
                key={city.name}
                className={`tz-city-row ${isHome ? 'tz-city-row--home' : ''} ${night ? 'tz-city-row--night' : ''}`}
              >
                <span className="tz-city-dot" style={{ background: night ? '#6366f1' : '#facc15' }} />
                <span className="tz-city-row-name">{city.name}</span>
                <span className="tz-city-row-offset">{formatOffset(city.offset)}</span>
                {showDate && <span className="tz-city-row-date">{dateStr}</span>}
                <span className="tz-city-row-time">{formatTime(time)}</span>
              </div>
            )
          })}
      </div>
    </main>
  )
}
