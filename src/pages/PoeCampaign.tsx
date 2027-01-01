import type { Dispatch, FocusEvent, KeyboardEvent as ReactKeyboardEvent, MouseEvent, PointerEvent, ReactNode, SetStateAction } from 'react'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import PageNavigation from '../components/PageNavigation'
import type { Act } from '../data/poeCampaign'
import './PoeCampaign.css'

type Campaign = { game: 1 | 2, acts: Act[], patch: string, children: ReactNode }

function readProgress(key: string, acts: Act[], game: Campaign['game']): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    // The original checklist combined the Wetlands key with the Chaos trial.
    const data = saved && typeof saved === 'object' && 'done' in saved ? saved.done : saved
    if (!Array.isArray(data)) return []
    if (game === 2 && Array.isArray(saved) && data.includes('2chaos')) data.push('2wet')
    return acts.flatMap((act, i) => act.stops.map(stop => i + stop.at))
      .filter(id => data.includes(id))
  } catch { return [] }
}

function marker(act: Act, id: string) {
  const [name, x, y, kind] = act.places[id]
  const n = act.stops.findIndex(s => s.at === id)
  const town = kind === 'town'
  const trial = act.stops[n]?.ascendancy
  const width = trial ? 232 : n >= 0 ? 212 : town ? 204 : 36 + name.length * 7.7
  const height = trial ? 114 : n >= 0 ? 76 : town ? 54 : 32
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

function MainQuestFlag() {
  return <path aria-hidden="true" fill="#ffce78" d="M-7 9V-9H8L3-4 8 1H-5V9Z" />
}

function Crown() {
  return <path aria-hidden="true" fill="#d3b1ff" d="M-9 -5L-4 0 0 -8 4 0 9 -5 7 4H-7ZM-7 6H7V8H-7Z" />
}

function TrialProgress({ acts, done }: { acts: Act[], done: string[] }) {
  const trials = acts.flatMap((act, i) => act.stops.filter(stop => stop.kind === 'Trial').map(stop => i + stop.at))
  return <output className="poe-trial-progress">{trials.filter(id => done.includes(id)).length} / {trials.length} trials</output>
}

function Lock({ x = 0 }: { x?: number }) {
  return <g transform={`translate(${x} 0)`} aria-hidden="true">
    <path d="M-3 0V-3a3 3 0 0 1 6 0V0" fill="none" stroke="#ffc680" strokeWidth="2" />
    <rect x="-5" y="-1" width="10" height="8" rx="1.5" fill="#ffc680" />
    <path d="M0 1v3" stroke="#402917" strokeWidth="1.5" />
  </g>
}

type Card = { index: number, id: string, anchor: SVGGElement, pinned: boolean }
type Progress = { done: string[], toggle: (index: number, id: string) => void }

function route(act: Act, via: string) {
  return via.split(' | ').map(leg => leg.split(' ').map(id => act.places[id][0]).join(' → ')).join('  ·  ↩ ')
}

function nextStop(act: Act, index: number, done: string[]) {
  return act.stops.find(stop => !done.includes(index + stop.at))
}

function centerStop(view: HTMLElement, section: Element) {
  if (view.scrollWidth <= view.clientWidth) return
  const marker = section.querySelector('.poe-map [role=button]:focus-visible')
    ?? section.querySelector('.poe-pin[aria-current]')
    ?? section.querySelector('.poe-start')
  if (!marker) return
  const pin = marker.getBoundingClientRect()
  const frame = view.getBoundingClientRect()
  view.scrollLeft += pin.left + pin.width / 2 - frame.left - frame.width / 2
}

function StopCard({ act, game, card, done, toggle, dismiss }: Progress & {
  act: Act, game: Campaign['game'], card: Card, dismiss: () => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  const { index, id, anchor, pinned } = card
  const database = game === 1 ? 'PoEDB' : 'PoE2DB'
  const stop = act.stops.find(item => item.at === id)
  const name = act.places[id][0]
  const checked = done.includes(index + id)

  // The page scrolls vertically and the phone map pans horizontally.
  useLayoutEffect(() => {
    const el = panel.current
    if (!el) return
    function position() {
      if (!el) return
      const box = anchor.getBoundingClientRect()
      const top = (document.querySelector('.poe-bar')?.getBoundingClientRect().bottom ?? 0) + 8
      if (box.bottom < top || box.top > window.innerHeight || box.right < 0 || box.left > window.innerWidth) {
        dismiss()
        return
      }
      el.style.maxHeight = Math.max(100, window.innerHeight - top - 10) + 'px'
      const { width, height } = el.getBoundingClientRect()
      const below = box.bottom + 10
      const above = box.top - height - 10
      let y = below + height <= window.innerHeight - 8 ? below : above
      let x = box.left + (box.width - width) / 2
      if (y < top) {
        x = box.left > window.innerWidth / 2 ? box.left - width - 10 : box.right + 10
        y = Math.min(window.innerHeight - height - 8, box.top + (box.height - height) / 2)
      }
      el.style.top = Math.max(top, y) + 'px'
      el.style.left = Math.max(8, Math.min(window.innerWidth - width - 8, x)) + 'px'
    }
    function onScroll() {
      if (pinned || anchor.matches(':focus-visible')) position()
      else dismiss()
    }
    function outside(e: Event) {
      if (e.target instanceof Node && !el?.contains(e.target) && !anchor.contains(e.target)) dismiss()
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (el?.contains(document.activeElement)) anchor.focus({ preventScroll: true })
        dismiss()
      }
    }
    position()
    if (pinned && anchor.matches(':focus-visible')) el.focus({ preventScroll: true })
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', position)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', position)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [anchor, pinned, dismiss])

  return <div ref={panel} id="poe-card" className={'poe-card' + (pinned ? ' pinned' : '')}
    role={pinned ? 'dialog' : 'tooltip'} aria-label={name} tabIndex={-1}>
    <div className="poe-card-title">
      <strong>{name}</strong>
      {pinned && <button aria-label="Close details" onClick={() => {
        anchor.focus({ preventScroll: true })
        dismiss()
      }}>×</button>}
    </div>
    {stop?.msq && <div className="poe-key"><svg width="16" height="16" viewBox="-10 -10 20 20"><MainQuestFlag /></svg>Main quest · {stop.msq}</div>}
    <b>{stop ? stop.prize : 'Route requirement'}</b>
    {stop?.ascendancy && <div className="poe-timing">
      <strong>Opens · {stop.ascendancy.opens}</strong>
      <strong>Suggested after {stop.ascendancy.after}</strong>
      {stop.ascendancy.reason}
    </div>}
    <p>{stop?.task ?? act.gates[id]}</p>
    {pinned ? <div className="poe-controls">
      {stop && <button onClick={() => toggle(index, id)}>{checked ? 'Undo completion' : 'Mark done'}</button>}
      <a target="_blank" rel="noreferrer" href={'https://' + database.toLowerCase() + '.tw/us/' + (stop?.source ?? 'Act_' + (index + 1))}>{database} ↗</a>
    </div> : <small>Click to pin{stop && (checked ? ' · Right-click to undo' : ' · Right-click to complete')}</small>}
  </div>
}

type MapProps = Progress & {
  game: Campaign['game']
  act: Act
  index: number
  card: Card | null
  setCard: Dispatch<SetStateAction<Card | null>>
}

function ActMap({ game, act, index, done, card, setCard, toggle }: MapProps) {
  const start = act.routes[0].split(' ')[0]
  const next = nextStop(act, index, done)
  const completed = act.stops.filter(s => done.includes(index + s.at)).length
  const preview = act.stops.find(stop => stop.at === card?.id)
  const target = preview ?? next
  const via = target ? ' ' + target.via + ' ' : ''

  function interactions(id: string) {
    function show(anchor: SVGGElement) {
      setCard(old => old?.pinned || old?.anchor === anchor ? old : { index, id, anchor, pinned: false })
    }
    function leave() {
      setCard(old => old?.index === index && old.id === id && !old.pinned ? null : old)
    }
    function pin(anchor: SVGGElement) {
      setCard(old => old?.pinned && old.anchor === anchor ? null : { index, id, anchor, pinned: true })
    }
    return {
      'aria-expanded': card?.id === id && card.pinned,
      'aria-describedby': card?.id === id && !card.pinned ? 'poe-card' : undefined,
      onPointerMove: (e: PointerEvent<SVGGElement>) => { if (e.pointerType === 'mouse') show(e.currentTarget) },
      onPointerLeave: leave,
      onFocus: (e: FocusEvent<SVGGElement>) => {
        if (!e.currentTarget.matches(':focus-visible')) return
        e.currentTarget.scrollIntoView({ behavior: 'instant', inline: 'center', block: 'nearest' })
        show(e.currentTarget)
      },
      onBlur: leave,
      onClick: (e: MouseEvent<SVGGElement>) => pin(e.currentTarget),
      onKeyDown: (e: ReactKeyboardEvent<SVGGElement>) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pin(e.currentTarget) }
      },
    }
  }

  return <section className="poe-act" aria-label={act.name} data-act={index}>
    <div className="poe-act-title">
      <h2><span>Act {index + 1}</span> {act.name}</h2>
      <span>{completed} / {act.stops.length} {next ? 'stops' : 'complete ✓'}</span>
    </div>
    <svg className="poe-map" style={game === 1 ? { backgroundPositionY: index * 100 / 9 + '%' } : undefined}
      viewBox="0 0 1200 450" role="group" aria-label={act.name + ' route map'}>
      <TravelLines act={act} via={via} /><TravelLines act={act} via={via} side />
      {Object.keys(act.places).map(id => {
        const { name, x, y, n, town, width, height } = marker(act, id)
        const checked = done.includes(index + id)
        const transform = `translate(${x} ${y})`
        const box = <rect className="poe-box" x={-width / 2} y={-height / 2} width={width} height={height} rx={n >= 0 || town ? 6 : 16} />
        const startBadge = id === start && <g className="poe-start" transform={`translate(0 ${game === 1 && town ? height / 2 + 9 : -height / 2 - 9})`}>
          <rect x="-32" y="-10" width="64" height="20" rx="4" fill="#ffe1a0" />
          <text y="4" fontWeight="800" fontSize="11" letterSpacing="1.6" fill="#172126">START</text>
        </g>
        if (act.gates[id]) return <g key={id} transform={transform} className="poe-region poe-gate"
          role="button" tabIndex={0} aria-label={'Unlock ' + name} {...interactions(id)}>
          {box}{startBadge}<Lock x={14 - width / 2} />
          <text className="poe-place" x="7" y="5">{name}</text>
        </g>
        if (n < 0) return <g key={id} transform={transform} className={town ? 'poe-town' : 'poe-region'}>
          {box}{startBadge}
          {town ? <TownBadge y={-14} /> : <path d="M0 -5L5 0 0 5 -5 0Z" transform={`translate(${14 - width / 2} 0)`} fill="#bccacf" />}
          <text className="poe-place" x={town ? 0 : 7} y={town ? 15 : 5}>{name}</text>
        </g>
        const item = act.stops[n]
        const timing = item.ascendancy
        const labelWidth = item.msq ? 146 : 164
        const longLabel = game === 1 && name.length >= (item.msq ? 19 : 23)
        const advice = timing ? `, opens after ${timing.opens}, suggested after ${timing.after}` : ''
        return <g key={id} transform={transform} className={'poe-pin' + (timing ? ' poe-ascendancy' : item.kind === 'Trial' ? ' poe-trial' : '') + (checked ? ' complete' : '')} role="button" tabIndex={0}
          aria-label={`${n + 1}. ${name}, ${item.target}${item.msq ? ', MSQ: ' + item.msq : ''}, ${item.prize}${advice}${checked ? ', complete' : ''}`}
          aria-current={next === item ? 'step' : undefined} aria-pressed={checked} {...interactions(id)}
          onContextMenu={e => { e.preventDefault(); toggle(index, id) }}>
          {box}
          {town && <TownBadge y={-43} />}
          <g transform={timing ? 'translate(0 -19)' : undefined}>
            <circle cx="-88" cy="-20" r="11" />
            <text x="-88" y="-15.5" fontSize="13" fontWeight="800" fill="#10171c">{checked ? '✓' : n + 1}</text>
            <text className="poe-place" textLength={longLabel ? labelWidth : undefined}
              lengthAdjust="spacingAndGlyphs" x={item.msq ? 0 : 11} y="-15">{name}</text>
            {item.msq && <g className="poe-msq" transform="translate(89 -20)"><MainQuestFlag /></g>}
            <text className="poe-target" y="6">{item.target}</text>
            {timing && <g transform="translate(-83 22)"><Crown /></g>}
            <text className="poe-prize" x={timing ? 10 : 0} y="27">{item.mapPrize ?? item.prize}</text>
          </g>
          {timing && <g className="poe-window">
            <path d="M-103 16H103" stroke="#cda8ff66" />
            <text y="32">Opens · {timing.opens}</text>
            <text y="49" fontWeight="bold">Suggested after {timing.after}</text>
          </g>}
        </g>
      })}
    </svg>
    <div className="poe-hint">
      {target ? <><strong>{target === next ? 'Next' : 'Route'} · {act.stops.indexOf(target) + 1}</strong>
        <span>{route(act, target.via)}</span></> : <><strong>All stops complete</strong><span>{act.hint}</span></>}
    </div>
  </section>
}

export default function PoeCampaign({ game, acts, patch, children }: Campaign) {
  const key = 'poe' + game + '-campaign-' + patch
  const total = acts.reduce((sum, act) => sum + act.stops.length, 0)
  const [done, setDone] = useState(() => readProgress(key, acts, game))
  const [saved, setSaved] = useState(true)
  const [active, setActive] = useState(0)
  const [fit, setFit] = useState(false)
  const [card, setCard] = useState<Card | null>(null)
  const map = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const dismiss = useCallback(() => setCard(null), [])
  const resume = useRef(Math.max(0, acts.findIndex((act, i) => !!nextStop(act, i, done))))

  const resizeAct = useRef<number | null>(null)
  const jumpY = useRef<number | null>(null)
  const goTo = useCallback((index: number) => {
    dismiss()
    const view = map.current
    const section = view?.querySelectorAll('section')[index]
    if (!view || !section || !bar.current) return
    window.scrollBy({ top: section.getBoundingClientRect().top - bar.current.offsetHeight, behavior: 'instant' })
    jumpY.current = window.scrollY
    centerStop(view, section)
    setActive(index)
  }, [dismiss])

  useLayoutEffect(() => {
    if (resizeAct.current !== null) goTo(resizeAct.current)
    resizeAct.current = null
  }, [fit, goTo])

  useLayoutEffect(() => {
    if (resume.current) goTo(resume.current)
    function track() {
      if (!map.current || !bar.current) return
      // Several act buttons can land at the same scroll limit on a tall screen.
      if (window.scrollY === jumpY.current) return
      jumpY.current = null
      const sections = [...map.current.querySelectorAll('section')]
      const top = bar.current.offsetHeight
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1) {
        setActive(acts.length - 1)
        return
      }
      const center = top + Math.min(window.innerHeight - top, sections[0].offsetHeight) / 2
      const index = sections.findIndex(el => el.getBoundingClientRect().bottom > center)
      setActive(index === -1 ? acts.length - 1 : index)
    }
    track()
    window.addEventListener('scroll', track)
    window.addEventListener('resize', track)
    return () => {
      window.removeEventListener('scroll', track)
      window.removeEventListener('resize', track)
    }
  }, [acts, goTo])

  const next = nextStop(acts[active], active, done)
  useLayoutEffect(() => {
    const view = map.current
    if (!view) return
    const section = view.querySelectorAll('section')[active]
    const center = () => centerStop(view, section)
    center()
    window.addEventListener('resize', center)
    return () => window.removeEventListener('resize', center)
  }, [active, next, fit])

  function update(ids: string[]) {
    setDone(ids)
    try {
      localStorage.setItem(key, JSON.stringify({ done: ids }))
      setSaved(true)
    } catch { setSaved(false) }
  }

  function toggle(index: number, id: string) {
    const stopId = index + id
    const removing = done.includes(stopId)
    const ids = removing ? done.filter(entry => entry !== stopId) : [...done, stopId]
    dismiss()
    update(ids)
    if (!removing && !nextStop(acts[index], index, ids)) {
      const later = acts.findIndex((act, i) => i > index && nextStop(act, i, ids))
      if (later >= 0) goTo(later)
    }
  }

  return <main className={'tool-page poe poe' + game}>
    <div className="poe-bar" ref={bar}>
      <header className="poe-heading">
        <PageNavigation section={'Path of Exile ' + game} />
        <h1><span>PoE {game}</span> Campaign {game === 1 ? 'essentials' : 'route'}</h1>
        <b>Patch {patch}</b>
        <div className="poe-progress"><strong aria-live="polite">{done.length} / {total} stops</strong>
          <progress value={done.length} max={total} aria-label="Total stops complete" />
        </div>
        <button className="poe-fit" onClick={() => { resizeAct.current = active; setFit(!fit) }}>{fit ? 'Enlarge' : 'Fit map'}</button>
      </header>
      <nav className="poe-acts" aria-label="Campaign acts">
        {acts.map((act, i) => <button key={act.name} aria-current={i === active ? 'step' : undefined} onClick={() => goTo(i)}>
          Act {i + 1}{!nextStop(act, i, done) && ' ✓'}<span>{act.name}</span>
        </button>)}
      </nav>
      <div className="poe-legend"><span>Story path</span><span>Detour</span>
        <div className="poe-key"><svg width="16" height="16" viewBox="-10 -10 20 20"><MainQuestFlag /></svg>MSQ objective</div>
        <div className="poe-key"><svg width="14" height="16" viewBox="-7 -8 14 16"><Lock /></svg> Unlocks</div>
        <div className="poe-key"><svg width="16" height="16" viewBox="-10 -10 20 20"><Crown /></svg> Ascendancy
          {game === 1 && <TrialProgress acts={acts} done={done} />}
        </div>
        <div className="poe-warning">Layouts vary. Follow zone names.</div>
        <small>Hover for details · Click to pin · Right-click to complete</small>
      </div>
    </div>
    <div className={'poe-scroll' + (fit ? ' fit' : '')} ref={map}>
      <div className="poe-atlas">
        {game === 2 && <img src="/images/poe2-atlas.svg" alt="" width="2400" height="6546" />}
        {acts.map((act, i) => <ActMap key={act.name} game={game} act={act} index={i} done={done} toggle={toggle}
          card={card?.index === i ? card : null} setCard={setCard} />)}
      </div>
    </div>
    {card && <StopCard game={game} act={acts[card.index]} card={card} done={done} toggle={toggle} dismiss={dismiss} />}
    <div className="poe-actions">
      <span>{saved ? 'Progress saves in this browser.' : 'Storage unavailable. Progress lasts until reload.'}</span>
      <button disabled={!done.length} onClick={() => { if (window.confirm(game === 1 ? 'Clear progress for all ten acts?' : 'Clear progress for all six acts?')) update([]) }}>Reset all</button>
    </div>
    <details className="poe-notes" open>
      <summary>Before maps · patch notes and checks</summary>
      {children}
    </details>
  </main>
}
