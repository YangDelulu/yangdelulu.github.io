import type { Dispatch, FocusEvent, KeyboardEvent as ReactKeyboardEvent, MouseEvent, PointerEvent, ReactNode, SetStateAction } from 'react'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import PageNavigation from '../components/PageNavigation'
import type { Act, Decision } from '../data/poeCampaign'
import './PoeCampaign.css'

type Campaign = { game: 1 | 2, acts: Act[], patch: string, children: ReactNode }

type Choices = Record<string, string>

function readProgress(key: string, acts: Act[], game: Campaign['game']) {
  const choices: Choices = {}
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    // The original checklist combined the Wetlands key with the Chaos trial.
    const data = saved && typeof saved === 'object' && 'done' in saved ? saved.done : saved
    if (!Array.isArray(data)) return { done: [], choices }
    if (saved && typeof saved === 'object' && 'choices' in saved && saved.choices && typeof saved.choices === 'object') {
      for (const { decision } of acts) {
        if (!decision) continue
        const value = (saved.choices as Choices)[decision.id]
        if (decision.options.some(option => option.key === value)) choices[decision.id] = value
      }
    }
    if (game === 2 && Array.isArray(saved) && data.includes('2chaos')) data.push('2wet')
    const done = acts.flatMap((act, i) => act.stops.map(stop => i + stop.at))
      .filter(id => data.includes(id))
    return { done, choices }
  } catch { return { done: [], choices } }
}

function landmark(act: Act, game: Campaign['game']) {
  return game === 1 ? act.places.town[0] : act.name
}

function marker(act: Act, id: string) {
  const [name, x, y, kind] = act.places[id]
  const n = act.stops.findIndex(s => s.at === id)
  const town = kind === 'town'
  const trial = act.stops[n]?.ascendancy
  const note = act.routeNotes?.find(item => item.at === id)
  const linked = act.decision?.locations[id]
  const width = trial ? 232 : n >= 0 ? 212 : town ? 204 : note ? 202 : linked ? 150 : 36 + name.length * 7.7
  const height = trial ? 114 : n >= 0 ? 76 : town || note ? 54 : linked ? 50 : 32
  return { name, x, y, town, n, width, height, note, linked }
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
type Progress = { done: string[], choices: Choices, toggle: (index: number, id: string) => void }

function DecisionPanel({ decision, choices, choose }: {
  decision: Decision, choices: Choices, choose: (key: string) => void
}) {
  const selected = decision.options.find(option => option.key === choices[decision.id])
  return <div className="poe-choice" role="radiogroup" aria-label={decision.title}>
    <div className="poe-choice-title"><strong>{decision.title}</strong>
      <span aria-live="polite">{selected?.turnIn ?? decision.prompt}</span>
    </div>
    <div className="poe-options">
      {decision.options.map(option => <label key={option.key}>
        <input type="radio" name={decision.id} checked={option === selected} onChange={() => choose(option.key)} />
        <span><strong>{option.action}</strong>{option.reward}</span>
      </label>)}
    </div>
  </div>
}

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

function StopCard({ act, game, card, done, choices, toggle, dismiss }: Progress & {
  act: Act, game: Campaign['game'], card: Card, dismiss: () => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  const { index, id, anchor, pinned } = card
  const database = game === 1 ? 'PoEDB' : 'PoE2DB'
  const stop = act.stops.find(item => item.at === id)
  const item = stop ?? act.routeNotes?.find(note => note.at === id)
  const decision = act.decision?.locations[id] ? act.decision : undefined
  const selected = decision?.options.find(option => option.key === choices[decision.id])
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
    {item?.msq && <div className="poe-key"><svg width="16" height="16" viewBox="-10 -10 20 20"><MainQuestFlag /></svg>Main quest · {item.msq}</div>}
    {item && !stop && <strong>{item.msq ? item.target : 'Optional · ' + item.target}</strong>}
    <b>{item ? selected?.reward ?? item.prize : 'Route requirement'}</b>
    {decision && <div className="poe-choice-info">
      <strong>{selected ? selected.action : decision.title}</strong>
      {selected?.turnIn ?? decision.summary}
    </div>}
    {stop?.ascendancy && <div className="poe-timing">
      <strong>Opens · {stop.ascendancy.opens}</strong>
      <strong>Suggested after {stop.ascendancy.after}</strong>
      {stop.ascendancy.reason}
    </div>}
    <p>{item?.task ?? act.gates[id]}</p>
    {pinned ? <div className="poe-controls">
      {stop && <button onClick={() => toggle(index, id)}>{checked ? 'Undo completion' : 'Mark done'}</button>}
      <a target="_blank" rel="noreferrer" href={'https://' + database.toLowerCase() + '.tw/us/' + (item?.source ?? 'Act_' + (index + 1))}>{database} ↗</a>
    </div> : <small>Click to pin{stop && (checked ? ' · Right-click to undo' : ' · Right-click to complete')}</small>}
  </div>
}

type MapProps = Progress & {
  choose: (decision: string, key: string) => void
  game: Campaign['game']
  act: Act
  index: number
  card: Card | null
  setCard: Dispatch<SetStateAction<Card | null>>
}

function ActMap({ game, act, index, done, choices, choose, card, setCard, toggle }: MapProps) {
  const start = act.routes[0].split(' ')[0]
  const next = nextStop(act, index, done)
  const completed = act.stops.filter(s => done.includes(index + s.at)).length
  const preview = act.stops.find(stop => stop.at === card?.id) ?? act.routeNotes?.find(note => note.at === card?.id)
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

  const { decision } = act
  const location = landmark(act, game)
  const heading = game === 1 ? act.name + ' · ' + location : location
  return <section className="poe-act" aria-label={heading} data-act={index}>
    <div className="poe-act-title">
      <h2><span>Act {index + 1}</span> {location}</h2>
      <span>{completed} / {act.stops.length} {next ? 'stops' : 'complete ✓'}</span>
    </div>
    {decision && <DecisionPanel decision={decision} choices={choices} choose={key => choose(decision.id, key)} />}
    <svg className="poe-map" style={game === 1 ? { backgroundPositionY: index * 100 / 9 + '%' } : undefined}
      viewBox="0 0 1200 450" role="group" aria-label={heading + ' route map'}>
      <TravelLines act={act} via={via} /><TravelLines act={act} via={via} side />
      {Object.keys(act.places).map(id => {
        const { name, x, y, n, town, width, height, note, linked } = marker(act, id)
        const plan = linked && decision && choices[decision.id]
        const action = linked && (plan ? (plan === id ? 'Help ' : 'Kill ') : '') + linked
        const checked = done.includes(index + id)
        const transform = `translate(${x} ${y})`
        const box = <rect className="poe-box" x={-width / 2} y={-height / 2} width={width} height={height} rx={n >= 0 || town ? 6 : 16} />
        const startBadge = id === start && <g className="poe-start" transform={`translate(0 ${game === 1 && town ? height / 2 + 9 : -height / 2 - 9})`}>
          <rect x="-32" y="-10" width="64" height="20" rx="4" fill="#ffe1a0" />
          <text y="4" fontWeight="800" fontSize="11" letterSpacing="1.6" fill="#172126">START</text>
        </g>
        if (note) return <g key={id} transform={transform} className={'poe-region poe-route-note' + (note.msq ? '' : ' optional')}
          role="button" tabIndex={0} aria-label={`${note.msq ? 'Story' : 'Optional'} · ${name}, ${note.target}, ${note.prize}`} {...interactions(id)}>
          {box}
          {note.msq && <g transform="translate(-86 -9) scale(.8)"><MainQuestFlag /></g>}
          <text className="poe-place" x={note.msq ? 7 : 0} y="-5">{name}</text>
          <text className="poe-note-detail" y="15">{note.msq ? note.mapPrize ?? note.target : 'Optional · ' + note.prize}</text>
        </g>
        if (act.gates[id] && action) return <g key={id} transform={transform} className="poe-region poe-gate poe-linked"
          role="button" tabIndex={0} aria-label={action + ' · ' + name} {...interactions(id)}>
          {box}
          <text className="poe-place" y="-5">{name}</text>
          <text className="poe-decision-label" y="15">{action}</text>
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
        const planned = plan && decision ? decision.options.find(option => option.key === plan) : undefined
        const advice = timing ? `, opens after ${timing.opens}, suggested after ${timing.after}` : ''
        const title = action ? name + ' · ' + action : name
        const longLabel = game === 1 && title.length >= (item.msq ? 19 : 23)
        const prize = planned?.reward ?? item.prize
        return <g key={id} transform={transform} className={'poe-pin' + (timing ? ' poe-ascendancy' : item.kind === 'Trial' ? ' poe-trial' : linked ? ' poe-linked' : '') + (checked ? ' complete' : '')} role="button" tabIndex={0}
          aria-label={`${n + 1}. ${title}, ${item.target}${item.msq ? ', MSQ: ' + item.msq : ''}, ${prize}${advice}${checked ? ', complete' : ''}`}
          aria-current={next === item ? 'step' : undefined} aria-pressed={checked} {...interactions(id)}
          onContextMenu={e => { e.preventDefault(); toggle(index, id) }}>
          {box}
          {town && <TownBadge y={-43} />}
          <g transform={timing ? 'translate(0 -19)' : undefined}>
            <circle cx="-88" cy="-20" r="11" />
            <text x="-88" y="-15.5" fontSize="13" fontWeight="800" fill="#10171c">{checked ? '✓' : n + 1}</text>
            <text className="poe-place" textLength={longLabel ? labelWidth : undefined}
              lengthAdjust="spacingAndGlyphs" x={item.msq ? 0 : 11} y="-15">{title}</text>
            {item.msq && <g className="poe-msq" transform="translate(89 -20)"><MainQuestFlag /></g>}
            <text className="poe-target" y="6">{item.target}</text>
            {timing && <g transform="translate(-83 22)"><Crown /></g>}
            <text className="poe-prize" x={timing ? 10 : 0} y="27">{planned?.mapReward ?? item.mapPrize ?? prize}</text>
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
      {target ? <><strong>{act.stops.includes(target) ? (target === next ? 'Next' : 'Route') + ' · ' + (act.stops.indexOf(target) + 1) : target.msq ? 'Story' : 'Optional'}</strong>
        <span>{route(act, target.via)}</span></> : <><strong>All stops complete</strong><span>{act.hint}</span></>}
    </div>
  </section>
}

export default function PoeCampaign({ game, acts, patch, children }: Campaign) {
  const key = 'poe' + game + '-campaign-' + patch
  const total = acts.reduce((sum, act) => sum + act.stops.length, 0)
  const [{ done, choices }, setProgress] = useState(() => readProgress(key, acts, game))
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

  function update(ids: string[], plans = choices) {
    const progress = { done: ids, choices: plans }
    setProgress(progress)
    try {
      localStorage.setItem(key, JSON.stringify(progress))
      setSaved(true)
    } catch { setSaved(false) }
  }

  function toggle(index: number, id: string) {
    const stopId = index + id
    const removing = done.includes(stopId)
    const ids = removing ? done.filter(entry => entry !== stopId) : [...done, stopId]
    dismiss()
    update(ids)
    // Keep the remaining story directions visible when the last reward comes before the boss.
    const endsOnStory = game === 2 || acts[index].stops.at(-1)?.msq
    if (!removing && endsOnStory && !nextStop(acts[index], index, ids)) {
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
          Act {i + 1}{!nextStop(act, i, done) && ' ✓'}<span>{landmark(act, game)}</span>
        </button>)}
      </nav>
      <div className="poe-legend"><span>Story path</span><span>Detour</span>
        <div className="poe-key"><svg width="16" height="16" viewBox="-10 -10 20 20"><MainQuestFlag /></svg>MSQ objective</div>
        <div className="poe-key"><svg width="14" height="16" viewBox="-7 -8 14 16"><Lock /></svg> Unlocks</div>
        <div className="poe-key"><svg width="16" height="16" viewBox="-10 -10 20 20"><Crown /></svg> Ascendancy
          {game === 1 && <TrialProgress acts={acts} done={done} />}
        </div>
        <div className="poe-warning">{game === 1 ? 'Only numbered stops count.' : 'Layouts vary. Follow zone names.'}</div>
        <small>Hover for details · Click to pin · Right-click to complete</small>
      </div>
    </div>
    <div className={'poe-scroll' + (fit ? ' fit' : '')} ref={map}>
      <div className="poe-atlas">
        {game === 2 && <img src="/images/poe2-atlas.svg" alt="" width="2400" height="6546" />}
        {acts.map((act, i) => <ActMap key={act.name} game={game} act={act} index={i} done={done} toggle={toggle}
          choices={choices} choose={(id, value) => update(done, { ...choices, [id]: value })}
          card={card?.index === i ? card : null} setCard={setCard} />)}
      </div>
    </div>
    {card && <StopCard game={game} act={acts[card.index]} card={card} done={done} choices={choices} toggle={toggle} dismiss={dismiss} />}
    <div className="poe-actions">
      <span>{saved ? 'Progress saves in this browser.' : 'Storage unavailable. Progress lasts until reload.'}</span>
      <button disabled={!done.length && !Object.keys(choices).length} onClick={() => { if (window.confirm(game === 1 ? 'Clear progress for all ten acts and your bandit plan?' : 'Clear progress for all six acts?')) update([], {}) }}>Reset all</button>
    </div>
    <details className="poe-notes" open>
      <summary>Before maps · patch notes and checks</summary>
      {children}
    </details>
  </main>
}
