import { useLayoutEffect, useRef, useState } from 'react'
import PageNavigation from '../components/PageNavigation'
import { acts, patch } from '../data/poeCampaign'
import type { Act } from '../data/poeCampaign'
import './PoeCampaign.css'

const key = 'poe2-campaign-' + patch
const total = acts.reduce((sum, act) => sum + act.stops.length, 0)

function readProgress(): string[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return acts.flatMap((act, i) => act.stops.map(stop => i + stop.at))
      .filter(id => Array.isArray(data) && data.includes(id))
  } catch { return [] }
}

// The atlas is one illustration. Each act shows its own band beneath the SVG route.
const bands = [[0, 247], [281, 253], [555, 245], [824, 256], [1143, 252], [1460, 385]]

function Landscape({ index }: { index: number }) {
  const [top, height] = bands[index]
  return <g aria-hidden="true" pointerEvents="none">
    <image href="/images/poe2-atlas.webp" y={-top * 450 / height}
      width={1200} height={1881 * 450 / height} preserveAspectRatio="none" />
    <rect width={1200} height={450} fill="#08151c" opacity=".52" />
  </g>
}

function marker(act: Act, id: string) {
  const [name, x, y, kind] = act.places[id]
  const n = act.stops.findIndex(s => s.at === id)
  const town = kind === 'town'
  const width = n >= 0 ? 212 : town ? 204 : 36 + name.length * 7.7
  const height = n >= 0 ? 76 : town ? 54 : 32
  return { name, x, y, town, n, width, height }
}

// Trim each arrow to the label edges so even short route segments show direction.
function inset(box: ReturnType<typeof marker>, dx: number, dy: number) {
  return Math.min(box.width / Math.abs(dx), box.height / Math.abs(dy)) / 2
}

function TravelLines({ act, via, side }: { act: Act, via: string, side?: boolean }) {
  return (side ? act.branches : act.routes).map(path => {
    const ids = path.split(' ')
    return ids.slice(1).map((id, i) => {
      const active = via.includes(` ${ids[i]} ${id} `)
      const from = marker(act, ids[i])
      const to = marker(act, id)
      const dx = to.x - from.x
      const dy = to.y - from.y
      const length = Math.hypot(dx, dy)
      const start = length * inset(from, dx, dy)
      const end = length * (1 - inset(to, dx, dy))
      const angle = Math.atan2(dy, dx) * 180 / Math.PI
      return <g key={path + id} className={active ? 'poe-leg' : undefined} transform={`translate(${from.x} ${from.y}) rotate(${angle})`} stroke={active ? '#fff7d4' : side ? '#8edacc' : '#f2cc88'} fill="none">
        <path d={`M${start} 0H${end - 5}`} stroke="#08161c" strokeWidth={active ? 8 : 5} />
        <path d={`M${start} 0H${end - 5}`} strokeDasharray={side ? '7 5' : undefined} strokeWidth={active ? 4 : 2.5} />
        <path transform={`translate(${end - 3} 0)`} d="M-9 -5L0 0 -9 5Z" fill={active ? '#fff7d4' : side ? '#8edacc' : '#f2cc88'} />
      </g>
    })
  })
}

function TownBadge({ y }: { y: number }) {
  return <g transform={`translate(0 ${y})`}>
    <rect x="-37" y="-10" width="74" height="20" rx="3" fill="#a8caff" />
    <path d="M-28 6V-6h3v3h3v-3h3v3h3v-3h3V6h-6V2h-3v4Z" fill="#142940" />
    <text x="11" y="4" fontSize="11" fontWeight="800" letterSpacing="1.7" fill="#142940">TOWN</text>
  </g>
}

function Lock({ x = 0 }: { x?: number }) {
  return <g transform={`translate(${x} 0)`} aria-hidden="true">
    <path d="M-3 0V-3a3 3 0 0 1 6 0V0" fill="none" stroke="#ffc680" strokeWidth="2" />
    <rect x="-5" y="-1" width="10" height="8" rx="1.5" fill="#ffc680" />
    <path d="M0 1v3" stroke="#402917" strokeWidth="1.5" />
  </g>
}

export default function PoeCampaign() {
  const [done, setDone] = useState(readProgress)
  const [saved, setSaved] = useState(true)
  const [index, setIndex] = useState(() => Math.max(0, acts.findIndex((item, i) =>
    item.stops.some(s => done.includes(i + s.at)) && !item.stops.every(s => done.includes(i + s.at)))))
  const [selected, setSelected] = useState(() => Math.max(0, acts[index].stops.findIndex(s => !done.includes(index + s.at))))
  const [fit, setFit] = useState(false)
  const map = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [gate, setGate] = useState<string | null>(null)
  const act = acts[index]
  const start = act.routes[0].split(' ')[0]
  const stop = act.stops[selected]
  const focus = gate ?? stop.at
  const current = index + stop.at
  const via = gate ? '' : ' ' + stop.via + ' '
  const directions = stop.via.split(' ').map(id => id === '|' ? '↩' : act.places[id][0])
    .join(' → ').replaceAll(' → ↩ → ', '  ·  ↩ ')

  useLayoutEffect(() => {
    const view = map.current
    if (view) view.scrollLeft = act.places[focus][1] / 1200 * view.scrollWidth - view.clientWidth / 2
  }, [act, focus, fit])

  function toggleGate(id: string) {
    setGate(gate === id ? null : id)
  }

  function select(n: number) {
    setGate(null)
    setSelected(n)
  }

  function update(ids: string[]) {
    setDone(ids)
    try {
      localStorage.setItem(key, JSON.stringify(ids))
      setSaved(true)
    } catch { setSaved(false) }
  }

  function toggle(id: string) {
    update(done.includes(id) ? done.filter(entry => entry !== id) : [...done, id])
  }

  function goTo(i: number) {
    setIndex(i)
    select(Math.max(0, acts[i].stops.findIndex(item => !done.includes(i + item.at))))
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return <main className="tool-page poe">
    <header className="poe-heading">
      <PageNavigation section="Path of Exile 2" />
      <h1><span>PoE 2</span> Campaign route</h1>
      <b>Patch {patch}</b>
      <div className="poe-progress"><strong>{done.length} / {total} stops</strong>
        <progress value={done.length} max={total} aria-label="Total stops complete" />
      </div>
      <button onClick={() => list.current?.scrollIntoView()}>Checklist ↓</button>
    </header>
    <nav className="poe-acts" aria-label="Campaign acts">
      {acts.map((item, i) => <button key={item.name} aria-current={i === index ? 'step' : undefined} onClick={() => goTo(i)}>
        Act {i + 1}{item.stops.every(s => done.includes(i + s.at)) && ' ✓'}<span>{item.name}</span>
      </button>)}
    </nav>
    <section aria-label={act.name}>
      <div className="poe-legend"><span>Story</span><span>Detour</span>
        <div className="poe-key"><svg width="14" height="16" viewBox="-7 -8 14 16"><Lock /></svg> Unlocks</div>
        <div className="poe-warning">Layouts vary. Follow zone names and arrows.</div>
        <small>Check <strong>Passive Skills → Character Bonuses</strong></small>
        <button onClick={() => setFit(!fit)}>{fit ? 'Enlarge' : 'Fit map'}</button>
      </div>
      <div className={'poe-map' + (fit ? ' fit' : '')} ref={map}>
        <svg viewBox="0 0 1200 450" role="group" aria-label={act.name + ' route map'}>
          <Landscape index={index} />
          <TravelLines act={act} via={via} /><TravelLines act={act} via={via} side />
          {Object.keys(act.places).map(id => {
            const { name, x, y, n, town, width, height } = marker(act, id)
            const checked = done.includes(index + id)
            const transform = `translate(${x} ${y})`
            const box = <rect className="poe-box" x={-width / 2} y={-height / 2} width={width} height={height} rx={n >= 0 || town ? 6 : 16} />
            if (act.gates[id]) return <g key={id} transform={transform} className="poe-region poe-gate"
              role="button" tabIndex={0} aria-label={'Unlock ' + name} aria-pressed={gate === id}
              onClick={() => toggleGate(id)} onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleGate(id) }
              }}>
              {box}<Lock x={14 - width / 2} />
              <text className="poe-place" x="7" y="5">{name}</text>
            </g>
            if (n < 0) return <g key={id} transform={transform} className={town ? 'poe-town' : 'poe-region'}>
              {box}
              {id === start && <g className="poe-start" transform={`translate(0 ${-height / 2 - 9})`}>
                <rect x="-32" y="-10" width="64" height="20" rx="4" fill="#ffe1a0" />
                <text y="4" fontWeight="800" fontSize="11" letterSpacing="1.6" fill="#172126">START</text>
              </g>}
              {town ? <TownBadge y={-14} /> : <path d="M0 -5L5 0 0 5 -5 0Z" transform={`translate(${14 - width / 2} 0)`} fill="#bccacf" />}
              <text className="poe-place" x={town ? 0 : 7} y={town ? 15 : 5}>{name}</text>
            </g>
            const item = act.stops[n]
            return <g key={id} transform={transform} className={'poe-pin' + (checked ? ' complete' : '')} role="button" tabIndex={0}
              aria-label={`${n + 1}. ${name}, ${item.target}, ${item.prize}${checked ? ', complete' : ''}`} aria-pressed={!gate && n === selected}
              onClick={() => select(n)} onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(n) }
              }}>
              {box}
              {town && <TownBadge y={-43} />}
              <circle cx="-88" cy="-20" r="11" />
              <text x="-88" y="-15.5" fontSize="13" fontWeight="800" fill="#10171c">{checked ? '✓' : n + 1}</text>
              <text className="poe-place" x="11" y="-15">{name}</text>
              <text className="poe-target" y="6">{item.target}</text>
              <text className="poe-prize" y="27">{item.mapPrize ?? item.prize}</text>
            </g>
          })}
        </svg>
      </div>
      <p className="poe-hint" aria-live="polite">
        <strong>{gate ? act.name : `To stop ${selected + 1}`}</strong> {gate ? act.hint : directions}
      </p>
      {gate ? <div className="poe-detail poe-unlock" aria-live="polite">
        <div><strong>{act.places[gate][0]}</strong> <span>Route requirement</span><p>{act.gates[gate]}</p></div>
        <button onClick={() => setGate(null)}>Back to stop {selected + 1}</button>
      </div> : <div className="poe-detail" aria-live="polite">
        <div><strong>{selected + 1} · {act.places[stop.at][0]}</strong> <span>{stop.prize}</span><p>{stop.task}</p></div>
        <div className="poe-controls">
          <button onClick={() => toggle(current)}>{done.includes(current) ? '✓ Done · Undo' : 'Mark done'}</button>
          {selected + 1 < act.stops.length && <button onClick={() => select(selected + 1)}>Next stop →</button>}
          {selected + 1 === act.stops.length && index < acts.length - 1 && <button onClick={() => goTo(index + 1)}>Next act →</button>}
        </div>
      </div>}
      <div className="poe-sub" ref={list}><h2>Act {index + 1} checklist</h2><span>Minion Witch choices</span></div>
      <p className="poe-overview">{act.hint}</p>
      {act.stops.map((item, n) => {
        const id = index + item.at
        const place = act.places[item.at][0]
        return <div className={'poe-row' + (done.includes(id) ? ' complete' : '')} key={id}>
          <button className="poe-locate" aria-label={'Locate ' + place} onClick={() => { select(n); window.scrollTo({ top: 0, behavior: 'instant' }) }}>{n + 1}</button>
          <label><input type="checkbox" checked={done.includes(id)} onChange={() => toggle(id)} />
            <span><strong>{place}</strong> {item.kind && <em>{item.kind}</em>}<span>{item.prize}</span></span>
          </label>
          <p>{item.task}</p>
          <a href={'https://poe2db.tw/us/' + (item.source ?? 'Act_' + (index + 1))} target="_blank" rel="noreferrer" aria-label={'Source for ' + place}>↗</a>
        </div>
      })}
      <details className="poe-gate-list">
        <summary>Act {index + 1} route requirements</summary>
        {Object.entries(act.gates).map(([id, instructions]) => <p key={id}>
          <strong>{act.places[id][0]}</strong> {instructions}
        </p>)}
      </details>
      <div className="poe-actions">
        <span>{saved ? 'Progress saves in this browser.' : 'Storage unavailable. Progress lasts until reload.'}</span>
        <button disabled={!done.length} onClick={() => { if (window.confirm('Clear progress for all six acts?')) update([]) }}>Reset all</button>
        {index < 5 && <button onClick={() => goTo(index + 1)}>Act {index + 2} →</button>}
      </div>
    </section>
    <details className="poe-notes" key={index} open={index === 5}>
      <summary>Before maps · patch notes and checks</summary>
      <p>Expect 100 Spirit from the three skulls (30 + 30 + 40) and 24 passive points across the campaign and Doryani’s first map hand-in. This excludes levelling and Expedition. Finish the two higher Ascension Trials separately for eight ascendancy points overall.</p>
      <p>Use the <a href="https://www.reddit.com/r/PathOfExile2/comments/1yi20mu/campaign_character_bonus_respec/">in-game bonuses panel</a> for choices and check map icons for passive books. Check Finn on the Freythorn hand-in. The extra life brew and Blind Beast potion remain unconfirmed in the launch bonus data. Check the Beast Pen on Isle of Kin and use the potion if it drops. The <a href="https://poe2db.tw/us/Trial_of_the_Ancestors">launch quest</a> points to Matiki in the Volcanic Warrens. Follow your quest marker if he moves.</p>
      <p>Patch {patch} · Checked 12 Dec 2026. The routes use area connections, quest requirements, rewards and map layouts from Steam build 27331740, cross-checked with <a href="https://poe2db.tw/us/Quest">PoE2DB</a> and <a href="https://raiddex.com/en/path-of-exile-2/quests">RaidDex</a>. The illustrations are decorative. Diagrams combine surface and underground areas. Follow the named exits and use ↩ for a return trip. The caravan moves between branches. References include the <a href="https://www.poe2-leveling.com/">campaign maps</a> and the <a href="https://mobalytics.gg/poe-2/guides/campaign-layout-act-1">Grelwood route</a>. <a href="https://pathofexile2.com/news/683">Release notes ↗</a></p>
    </details>
  </main>
}
