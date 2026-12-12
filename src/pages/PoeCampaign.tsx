import { useEffect, useRef, useState } from 'react'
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

// Original relief and coastlines. Only the labelled connections carry route information.
const terrain = [
  ['#344538', 'M-40 70 Q100 0 170 70 T420 40 T820 0 L1030 -50 V430 H-40Z', 'M-30 260 Q143 65 281 174 T560 199 T740 270 T1080 290'],
  ['#554331', 'M-40 -50 H1040 V360 Q820 295 701 391 T420 370 T-40 410Z', 'M780 -20 Q608 45 611 166 T391 281 T101 400'],
  ['#244338', 'M-50 -40 H1050 V410 H370 Q485 267 278 274 T-50 168Z M20 320 Q170 230 275 327 L300 435 H10Z', 'M275 -30 Q80 188 347 164 T676 239 T1000 170'],
  ['#424838', 'M0 10 L197 16 169 88 37 112Z M200 60 L316 95 380 256 231 221Z M370 12 L538 47 583 144 430 140Z M22 167 L167 191 181 334 67 387Z M588 12 L782 8 764 91 600 94Z M799 42 L981 51 924 176 817 168Z M557 192 L692 155 778 211 946 238 937 331 799 318 665 258 588 289Z M319 286 L490 253 552 390 392 395Z', ''],
  ['#464033', 'M38 430 L55 280 124 201 30 83 180 16 319 30 436 0 883 0 954 81 818 137 929 202 1002 400Z', 'M329 -10 Q521 124 371 235 T526 423'],
  ['#48333c', 'M27 122 L166 159 311 58 683 -12 936 5 968 158 824 192 742 299 576 378 478 344 85 410Z', 'M204 -20 Q279 158 481 185 T755 407'],
]

function Landscape({ index }: { index: number }) {
  const [land, coast, river] = terrain[index]
  return <g aria-hidden="true" pointerEvents="none">
    <defs>
      <pattern id="sea" width="26" height="14" patternUnits="userSpaceOnUse">
        <path d="M0 7 q6 -3 13 0 t13 0" stroke="#81b2bb" opacity=".09" fill="none" />
      </pattern>
      <filter id="rugged" x="-20%" y="-25%" width="140%" height="150%">
        <feTurbulence type="fractalNoise" baseFrequency=".021" numOctaves="4" seed={index + 1} result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="54" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <pattern id="ridgeline" width="240" height="144" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
        {[8, 18, 31, 39, 48, 67, 88, 94, 101, 123, 133].map(y =>
          <path key={y} d={`M0 ${y} q60 -45 120 0 t120 0`} fill="none" stroke="#ead6a3" opacity=".14" />)}
      </pattern>
      <pattern id="relief" width="278" height="164" patternUnits="userSpaceOnUse">
        <path d="M12 83l23-30 9 11 14-26 31 45 -31-28-7 13-9-3-8 10-4-7zM87 83l14-19 20 23-20-14z" fill="#dfcea0" opacity=".22" />
        <path d="M27 82l9-21 8 13 14-29 22 38M34 82l8-9m-2 12 13-16m-7 17 13-16m-4 16 8-12m-2 13 6-9" fill="none" stroke="#101f1e" strokeWidth="2" />
        <path d="M175 131l6-16 6 16h-5v4h-2v-4zM196 141l6-16 6 16h-5v4h-2v-4zM218 118l6-16 6 16h-5v4h-2v-4z" fill="#071718" opacity=".55" />
      </pattern>
      <radialGradient id="shade"><stop stopColor="#081417" stopOpacity=".08" /><stop offset="1" stopColor="#091419" stopOpacity=".52" /></radialGradient>
    </defs>
    <rect width="1000" height="410" fill="#163540" />
    <rect width="1000" height="410" fill="url(#sea)" />
    <g filter="url(#rugged)">
      <path d={coast} stroke="#8eb9bf" strokeOpacity=".24" strokeWidth="23" />
      <path d={coast} fill={land} stroke="#b6b99a" strokeWidth="3" />
      <path d={coast} fill="url(#ridgeline)" />
      {river && <path d={river} stroke="#193540" strokeWidth="13" fill="none" />}
    </g>
    <path d={coast} fill="url(#relief)" />
    <rect width="1000" height="410" fill="url(#shade)" />
    <path d="M14 34V14H34M966 14H986V34M14 376V396H34M966 396H986V376" stroke="#ddc28a" fill="none" opacity=".6" />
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

function TravelLines({ act, side }: { act: Act, side?: boolean }) {
  return (side ? act.branches : act.routes).map(path => {
    const ids = path.split(' ')
    return ids.slice(1).map((id, i) => {
      const from = marker(act, ids[i])
      const to = marker(act, id)
      const dx = to.x - from.x
      const dy = to.y - from.y
      const length = Math.hypot(dx, dy)
      const start = length * inset(from, dx, dy)
      const end = length * (1 - inset(to, dx, dy))
      const angle = Math.atan2(dy, dx) * 180 / Math.PI
      return <g key={path + id} transform={`translate(${from.x} ${from.y}) rotate(${angle})`} stroke={side ? '#8edacc' : '#f2cc88'} fill="none">
        <path d={`M${start} 0H${end - 5}`} stroke="#0d181b" strokeWidth="5" />
        <path d={`M${start} 0H${end - 5}`} strokeDasharray={side ? '7 5' : undefined} strokeWidth="2.5" />
        <path transform={`translate(${end - 3} 0)`} d="M-9 -5L0 0 -9 5Z" fill={side ? '#8edacc' : '#f2cc88'} />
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

export default function PoeCampaign() {
  const [done, setDone] = useState(readProgress)
  const [saved, setSaved] = useState(true)
  const [index, setIndex] = useState(() => Math.max(0, acts.findIndex((item, i) =>
    item.stops.some(s => done.includes(i + s.at)) && !item.stops.every(s => done.includes(i + s.at)))))
  const [selected, select] = useState(() => Math.max(0, acts[index].stops.findIndex(s => !done.includes(index + s.at))))
  const [fit, setFit] = useState(false)
  const map = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const act = acts[index]
  const stop = act.stops[selected]
  const current = index + stop.at

  useEffect(() => {
    const view = map.current
    if (view) view.scrollLeft = act.places[stop.at][1] / 1200 * view.scrollWidth - view.clientWidth / 2
  }, [act, stop, fit])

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
      <div className="poe-legend"><span>Story / travel</span><span>Detour</span>
        <small>Use rewards, then check <strong>Passive Skills → Character Bonuses</strong> before leaving each act.</small>
        <button onClick={() => setFit(!fit)}>{fit ? 'Enlarge' : 'Fit map'}</button>
      </div>
      <div className={'poe-map' + (fit ? ' fit' : '')} ref={map}>
        <svg viewBox="0 0 1200 450" role="group" aria-label={act.name + ' route map'}>
          <g transform="scale(1.2 1.1)"><Landscape index={index} /></g>
          <TravelLines act={act} /><TravelLines act={act} side />
          {Object.keys(act.places).map(id => {
            const { name, x, y, n, town, width, height } = marker(act, id)
            const checked = done.includes(index + id)
            const transform = `translate(${x} ${y})`
            const box = <rect className="poe-box" x={-width / 2} y={-height / 2} width={width} height={height} rx={n >= 0 || town ? 6 : 16} />
            if (n < 0) return <g key={id} transform={transform} className={town ? 'poe-town' : 'poe-region'}>
              {box}
              {town ? <TownBadge y={-14} /> : <path d="M0 -5L5 0 0 5 -5 0Z" transform={`translate(${14 - width / 2} 0)`} fill="#bccacf" />}
              <text className="poe-place" x={town ? 0 : 7} y={town ? 15 : 5}>{name}</text>
            </g>
            const item = act.stops[n]
            return <g key={id} transform={transform} className={'poe-pin' + (checked ? ' complete' : '')} role="button" tabIndex={0}
              aria-label={`${n + 1}. ${name}, ${item.target}, ${item.prize}${checked ? ', complete' : ''}`} aria-pressed={n === selected}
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
      <p className="poe-hint"><strong>{act.name}</strong> {act.hint}</p>
      <div className="poe-detail" aria-live="polite">
        <div><strong>{selected + 1} · {act.places[stop.at][0]}</strong> <span>{stop.prize}</span><p>{stop.task}</p></div>
        <div className="poe-controls">
          <button onClick={() => toggle(current)}>{done.includes(current) ? '✓ Done · Undo' : 'Mark done'}</button>
          {selected + 1 < act.stops.length && <button onClick={() => select(selected + 1)}>Next stop →</button>}
          {selected + 1 === act.stops.length && index < acts.length - 1 && <button onClick={() => goTo(index + 1)}>Next act →</button>}
        </div>
      </div>
      <div className="poe-sub" ref={list}><h2>Act {index + 1} checklist</h2><span>Minion Witch choices</span></div>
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
      <div className="poe-actions">
        <span>{saved ? 'Progress saves in this browser.' : 'Storage unavailable. Progress lasts until reload.'}</span>
        <button disabled={!done.length} onClick={() => { if (window.confirm('Clear progress for all six acts?')) update([]) }}>Reset all</button>
        {index < 5 && <button onClick={() => goTo(index + 1)}>Act {index + 2} →</button>}
      </div>
    </section>
    <details className="poe-notes" key={index} open={index === 5}>
      <summary>Before maps · patch notes and checks</summary>
      <p>Expect 100 Spirit from the three skulls (30 + 30 + 40) and 24 passive points across the campaign and Doryani’s first map hand-in. This excludes levelling and Expedition. Finish the two higher Ascension Trials separately for eight ascendancy points overall.</p>
      <p>Use the <a href="https://www.reddit.com/r/PathOfExile2/comments/1yi20mu/campaign_character_bonus_respec/">in-game bonuses panel</a> for choices and check map icons for passive books. Check Finn when handing in Ominous Altars. The extra life brew and the Blind Beast lightning potion appear in some databases but lack matching bonus entries here. Skip a dedicated trip unless the client shows a reward.</p>
      <p>Patch 1.0.0 · 11 Dec 2026. Launch snapshot from the 1.0 client’s area connections, quest rewards and map pins, cross-checked with <a href="https://poe2db.tw/us/Quest">PoE2DB</a> and <a href="https://raiddex.com/en/path-of-exile-2/quests">RaidDex</a>. Diagrams combine surface and underground areas and omit some story travel. Use zone names to navigate when the layout changes. <a href="https://pathofexile2.com/news/683">Release notes ↗</a></p>
    </details>
  </main>
}
