import type { Dispatch, FocusEvent, KeyboardEvent as ReactKeyboardEvent, MouseEvent, PointerEvent, ReactNode, SetStateAction } from 'react'
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import PageNavigation from '../components/PageNavigation'
import type { Act, Decision } from '../data/poeCampaign'
import type { Step } from '../data/poe1Walkthrough'
import { banditState } from '../data/poeBandits'
import './PoeCampaign.css'

type Campaign = { game: 1 | 2, acts: Act[], patch: string, children: ReactNode, walkthrough?: Step[][] }

type Choices = Record<string, string>

function readProgress(key: string, acts: Act[], game: Campaign['game']) {
  const choices: Choices = {}
  const empty = { done: [], choices, encounters: [] }
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    // The original checklist combined the Wetlands key with the Chaos trial.
    const data = saved && typeof saved === 'object' && 'done' in saved ? saved.done : saved
    if (!Array.isArray(data)) return empty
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
    const checks = saved && typeof saved === 'object' && 'encounters' in saved && saved.encounters
    // Older saves only recorded the shared quest. A claimed reward covers all encounters.
    const encounters = acts.flatMap(({ decision }, i) => decision
      ? Object.keys(decision.locations).map(id => i + id).filter(id =>
        done.includes(i + decision.at) || (Array.isArray(checks) && checks.includes(id)))
      : [])
    return { done, choices, encounters }
  } catch { return empty }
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
  const width = linked ? 150 : trial ? 232 : n >= 0 ? 212 : town ? 204 : note ? 202 : 36 + name.length * 7.7
  const height = linked ? 50 : trial ? 114 : n >= 0 ? 76 : town || note ? 54 : 32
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
type Progress = {
  done: string[]
  choices: Choices
  encounters: string[]
  toggle: (index: number, id: string) => void
  toggleEncounter: (index: number, id: string) => void
}

function encounterLabel(decision: Decision, id: string, plan?: string) {
  return (plan ? (plan === id ? 'Help ' : 'Kill ') : '') + decision.locations[id].name
}

function DecisionChecks({ decision, index, progress, only }: {
  decision: Decision, index: number, progress: Progress, only?: string
}) {
  const { done, choices, encounters, toggle, toggleEncounter } = progress
  const plan = choices[decision.id]
  const complete = done.includes(index + decision.at)
  return <div className="poe-checks" role="group" aria-label="Bandit progress">
    {(only ? [only] : Object.keys(decision.locations)).map(id =>
      <label key={id}>
        <input type="checkbox" checked={encounters.includes(index + id)} disabled={complete} onChange={() => toggleEncounter(index, id)} />
        {encounterLabel(decision, id, plan)}
      </label>)}
    <label className="poe-claim">
      <input type="checkbox" checked={complete} onChange={() => toggle(index, decision.at)} />
      {decision.completion}
    </label>
  </div>
}

function DecisionPanel({ decision, index, progress, choose }: {
  decision: Decision, index: number, progress: Progress, choose: (key: string) => void
}) {
  const { selected, complete, message } = banditState(decision, index, progress)
  return <div className="poe-choice" role="radiogroup" aria-label={decision.title}>
    <div className="poe-choice-title"><strong>{complete ? 'Bandits · Complete' : decision.title}</strong>
      <span aria-live="polite">{complete ? message + ' Uncheck the Apex to edit.' : message}</span>
    </div>
    <div className="poe-options">
      {decision.options.map(option => <label key={option.key}>
        <input type="radio" name={decision.id} checked={option === selected} disabled={complete && !!selected} onChange={() => choose(option.key)} />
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
    ?? section.querySelector('.poe-route-note[data-continue]')
    ?? section.querySelector('.poe-start')
  if (!marker) return
  const pin = marker.getBoundingClientRect()
  const frame = view.getBoundingClientRect()
  view.scrollLeft += pin.left + pin.width / 2 - frame.left - frame.width / 2
}

function revealNext(section: Element, top: number) {
  const target = section.querySelector('.poe-pin[aria-current]') ?? section.querySelector('.poe-hint')
  if (!target) return
  const box = target.getBoundingClientRect()
  const offset = box.top < top ? box.top - top - 8 : Math.max(0, box.bottom - window.innerHeight + 10)
  if (offset) window.scrollBy({ top: offset, behavior: 'instant' })
}

function StopCard({ act, game, card, progress, dismiss }: {
  act: Act, game: Campaign['game'], card: Card, progress: Progress, dismiss: () => void
}) {
  const { done, toggle } = progress
  const panel = useRef<HTMLDivElement>(null)
  const { index, id, anchor, pinned } = card
  const database = game === 1 ? 'PoEDB' : 'PoE2DB'
  const claim = act.decision?.id === id
  const decision = claim || act.decision?.locations[id] ? act.decision : undefined
  const stop = act.stops.find(item => item.at === (claim ? decision?.at : id))
  const item = stop ?? act.routeNotes?.find(note => note.at === id)
  const quest = decision ? act.stops.find(s => s.at === decision.at) : item
  const state = decision && banditState(decision, index, progress)
  const selected = state?.selected
  const name = claim ? 'Deal with the Bandits' : act.places[id][0]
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
    {quest?.msq && !state?.complete && <div className="poe-key"><svg width="16" height="16" viewBox="-10 -10 20 20"><MainQuestFlag /></svg>Main quest · {quest.msq}</div>}
    {stop?.utility && <strong>Optional hideout unlock</strong>}
    {item && !stop && <strong>{item.msq ? item.target : 'Optional · ' + item.target}</strong>}
    <b>{selected ? selected.action + ' · ' + selected.reward : quest?.prize ?? 'Route requirement'}</b>
    {decision && state && <div className="poe-choice-info">
      <strong>{state.complete ? 'Reward secured' : selected ? state.count + '/' + state.required + ' amulets' : decision.title}</strong>
      {selected || state.complete ? state.message : decision.summary}
    </div>}
    {stop?.ascendancy && <div className="poe-timing">
      <strong>Opens · {stop.ascendancy.opens}</strong>
      <strong>Suggested after {stop.ascendancy.after}</strong>
      {stop.ascendancy.reason}
    </div>}
    <p>{state?.complete ? 'Uncheck the Apex to change your plan or correct an encounter.' : claim ? 'Pick up each slain bandit’s amulet. Only the hand-in counts toward the campaign total.' : item?.task ?? act.gates[id]}</p>
    {decision && pinned && <DecisionChecks decision={decision} index={index} progress={progress} only={claim ? undefined : id} />}
    {pinned ? <div className="poe-controls">
      {decision ? <span>Only the Apex counts as a stop.</span>
        : stop ? <button onClick={() => toggle(index, id)}>{checked ? 'Undo completion' : 'Mark done'}</button>
          : game === 1 && <span>Directions only · No check needed</span>}
      <a target="_blank" rel="noreferrer" href={'https://' + database.toLowerCase() + '.tw/us/' + (quest?.source ?? 'Act_' + (index + 1))}>{database} ↗</a>
    </div> : <small>{decision ? claim ? 'Click for details · Right-click to toggle the Apex' : state?.complete ? 'Click to review the reward' : 'Click for checks · Right-click to toggle this encounter' : <>Click to pin{stop && (checked ? ' · Right-click to undo' : ' · Right-click to complete')}</>}</small>}
  </div>
}

type MapProps = {
  progress: Progress
  choose: (decision: Decision, index: number, key: string) => void
  goTo: (index: number) => void
  game: Campaign['game']
  act: Act
  index: number
  card: Card | null
  setCard: Dispatch<SetStateAction<Card | null>>
}

function Walkthrough({ act, index, steps, progress, goTo, choose }: MapProps & { steps: Step[] }) {
  const { done, toggle } = progress
  const { decision } = act
  const bandits = decision && banditState(decision, index, progress)
  const next = nextStop(act, index, done)
  const count = act.stops.filter(s => done.includes(index + s.at)).length
  return <section className="poe-act poe-walk" aria-label={act.name + ' walkthrough'} data-act={index}>
    <div className="poe-walk-title">
      <div aria-hidden="true" style={{ backgroundPositionY: index * 100 / 9 + '%' }} />
      <h2><span>{act.name}</span>{act.places.town[0]}</h2>
      <strong>{count} / {act.stops.length} stops</strong>
    </div>
    {decision && <>
      <DecisionPanel decision={decision} index={index} progress={progress} choose={key => choose(decision, index, key)} />
      <DecisionChecks decision={decision} index={index} progress={progress} />
    </>}
    <ol className="poe-steps">
      {steps.map(step => {
        const n = act.stops.findIndex(stop => stop.at === step.stop)
        const stop = act.stops[n]
        const item = stop ?? act.routeNotes?.find(note => note.at === (step.note ?? step.stop))
        const checked = stop && done.includes(index + stop.at)
        const choice = decision && stop?.at === decision.at ? bandits : undefined
        const optional = item?.utility || step.optional || (item && !stop && !item.msq)
        const title = step.title ?? item?.target
        const recipient = choice?.selected
        const path = choice ? recipient ? act.places[recipient.destination][0] : 'Bandit reward' : route(act, step.via)
        const detail = choice && !recipient && !choice.complete ? decision?.summary : choice?.message
        const kind = optional ? 'Optional' : stop?.kind === 'Trial' ? 'Trial' : stop?.ascendancy ? 'Labyrinth' : stop ? 'Reward' : 'Story'
        return <li key={step.stop ?? step.note ?? step.title} data-kind={kind} className={checked ? 'complete' : undefined} aria-current={stop && stop === next ? 'step' : undefined}>
          <div className="poe-step-icon" aria-hidden="true">{stop ? checked ? '✓' : n + 1 : optional ? '◇' : <svg width="16" height="18" viewBox="-8 -9 16 18"><MainQuestFlag /></svg>}</div>
          <div className="poe-step-copy">
            <div className="poe-step-path"><span>{kind}</span>{path}</div>
            <h3>{title}</h3>
            <p>{detail ?? step.detail ?? item?.task}</p>
            {item?.ascendancy && <p className="poe-lab-detail">{item.ascendancy.opens} · Suggested after {item.ascendancy.after}. {item.ascendancy.reason}</p>}
          </div>
          {stop && <label className="poe-step-reward">
            <input type="checkbox" checked={checked} aria-label={choice ? 'Apex received' : title + ' · ' + act.places[stop.at][0]} onChange={() => toggle(index, stop.at)} />
            <span>{choice && <strong>Apex received</strong>}{recipient?.reward ?? stop.prize}</span>
          </label>}
        </li>
      })}
    </ol>
    <div className="poe-hint"><span>{act.hint}</span>{index < 9 && <button onClick={() => goTo(index + 1)}>Act {index + 2} →</button>}</div>
  </section>
}

function ActMap({ game, act, index, progress, choose, card, setCard, goTo }: MapProps) {
  const { done, choices, encounters, toggle, toggleEncounter } = progress
  const start = act.routes[0].split(' ')[0]
  const next = nextStop(act, index, done)
  const completed = act.stops.filter(s => done.includes(index + s.at)).length
  const { decision } = act
  const bandits = decision && banditState(decision, index, progress)
  const encounter = card && decision?.locations[card.id]
  const claim = decision && card?.id === decision.id
  const preview = encounter ? undefined : act.stops.find(stop => stop.at === (claim ? decision.at : card?.id)) ?? act.routeNotes?.find(note => note.at === card?.id)
  const target = preview ?? next
  const remaining = act.routeNotes?.filter(note => act.finish?.includes(note.at)).map(note => note.via)
  const reward = decision && target?.at === decision.at && !encounter
  const recipient = bandits?.selected?.destination
  const destination = bandits?.ready ? recipient : bandits?.pending[0]
  const banditRoute = reward && decision && destination && !bandits?.complete
    ? decision.locations[destination]?.via ?? 'town' : undefined
  const choicesRoute = reward && decision && !bandits?.selected && !bandits?.complete
    ? Object.values(decision.locations).map(place => place.via).join(' | ') : undefined
  const directions = (reward ? banditRoute ?? choicesRoute : encounter?.via ?? target?.via) ?? remaining?.join(' | ') ?? ''
  const via = ' ' + directions + ' '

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

  const location = landmark(act, game)
  const heading = game === 1 ? act.name + ' · ' + location : location
  return <section className="poe-act" aria-label={heading} data-act={index}>
    <div className="poe-act-title">
      <h2><span>Act {index + 1}</span> {location}</h2>
      <span>{completed} / {act.stops.length} {next ? 'stops' : act.finish ? 'stops ✓' : 'complete ✓'}</span>
    </div>
    {decision && <>
      <DecisionPanel decision={decision} index={index} progress={progress} choose={key => choose(decision, index, key)} />
      <DecisionChecks decision={decision} index={index} progress={progress} />
    </>}
    <svg className="poe-map" style={game === 1 ? { backgroundPositionY: index * 100 / 9 + '%' } : undefined}
      viewBox="0 0 1200 450" role="group" aria-label={heading + ' route map'}>
      <TravelLines act={act} via={via} /><TravelLines act={act} via={via} side />
      {Object.keys(act.places).map(id => {
        const { name, x, y, n, town, width, height, note, linked } = marker(act, id)
        const plan = linked && decision && choices[decision.id]
        const action = linked && decision && encounterLabel(decision, id, plan)
        const marked = encounters.includes(index + id)
        const checked = done.includes(index + id)
        const transform = `translate(${x} ${y})`
        const box = <rect className="poe-box" x={-width / 2} y={-height / 2} width={width} height={height} rx={n >= 0 || town ? 6 : 16} />
        const startBadge = id === start && <g className="poe-start" transform={`translate(0 ${game === 1 && town ? height / 2 + 9 : -height / 2 - 9})`}>
          <rect x="-32" y="-10" width="64" height="20" rx="4" fill="#ffe1a0" />
          <text y="4" fontWeight="800" fontSize="11" letterSpacing="1.6" fill="#172126">START</text>
        </g>
        if (note) return <g key={id} transform={transform} className={'poe-region poe-route-note' + (note.msq ? '' : ' optional')}
          data-continue={!next && act.finish?.[0] === id ? '' : undefined}
          role="button" tabIndex={0} aria-label={`${note.msq ? 'Story' : 'Optional'} · ${name}, ${note.target}, ${note.prize}`} {...interactions(id)}>
          {box}
          {note.msq && <g transform="translate(-86 -9) scale(.8)"><MainQuestFlag /></g>}
          <text className="poe-place" x={note.msq ? 7 : 0} y="-5">{name}</text>
          <text className="poe-note-detail" y="15">{note.msq ? note.mapPrize ?? note.target : 'Optional · ' + note.prize}</text>
        </g>
        if (action) return <g key={id} transform={transform} className={'poe-region poe-linked' + (marked ? ' complete' : '')}
          data-recipient={bandits?.ready && recipient === id ? '' : undefined}
          role="button" tabIndex={0} aria-label={action + ' · ' + name} aria-pressed={marked} {...interactions(id)}
          onContextMenu={e => { e.preventDefault(); toggleEncounter(index, id) }}>
          {box}
          <text className="poe-place" y="-5">{name}</text>
          <text className="poe-decision-label" y="15">{marked && '✓ '}{action}</text>
        </g>
        if (act.gates[id]) return <g key={id} transform={transform} className="poe-region poe-gate"
          role="button" tabIndex={0} aria-label={'Unlock ' + name} {...interactions(id)}>
          {box}{startBadge}<Lock x={14 - width / 2} />
          <text className="poe-place" x="7" y="5">{name}</text>
        </g>
        if (n < 0) return <g key={id} transform={transform} className={town ? 'poe-town' : 'poe-region'}
          data-recipient={bandits?.ready && recipient === id ? '' : undefined}>
          {box}{startBadge}
          {town ? <TownBadge y={-14} /> : <path d="M0 -5L5 0 0 5 -5 0Z" transform={`translate(${14 - width / 2} 0)`} fill="#bccacf" />}
          <text className="poe-place" x={town ? 0 : 7} y={town ? 15 : 5}>{name}</text>
        </g>
        const item = act.stops[n]
        const timing = item.ascendancy
        const labelWidth = item.msq ? 146 : 164
        const advice = timing ? `, opens after ${timing.opens}, suggested after ${timing.after}` : ''
        const longLabel = game === 1 && name.length >= (item.msq ? 19 : 23)
        return <g key={id} transform={transform} className={'poe-pin' + (timing ? ' poe-ascendancy' : item.kind === 'Trial' ? ' poe-trial' : item.utility ? ' poe-utility' : '') + (checked ? ' complete' : '')} role="button" tabIndex={0}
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
      {decision && bandits && <g className={'poe-pin poe-apex' + (bandits.complete ? ' complete' : '')}
        transform={`translate(${decision.position.join(' ')})`} role="button" tabIndex={0}
        aria-label={`Deal with the Bandits, ${bandits.complete ? decision.completion : bandits.message}`}
        aria-pressed={bandits.complete} aria-current={next?.at === decision.at ? 'step' : undefined}
        {...interactions(decision.id)} onContextMenu={e => { e.preventDefault(); toggle(index, decision.at) }}>
        <rect className="poe-box" x="-111" y="-38" width="222" height="76" rx="6" />
        <circle cx="-91" cy="-20" r="11" />
        <text x="-91" y="-15.5" fontSize="13" fontWeight="800" fill="#10171c">{bandits.complete ? '✓' : act.stops.findIndex(s => s.at === decision.at) + 1}</text>
        <text className="poe-apex-title" x="10" y="-15">Bandit reward</text>
        <text className="poe-target" y="6">{bandits.complete ? decision.completion : bandits.selected ? 'Hand in to ' + bandits.selected.recipient : 'Choose one reward'}</text>
        <text className="poe-prize" y="27">{bandits.complete ? 'Quest complete' : bandits.selected ? bandits.count + '/' + bandits.required + ' amulets' : '+1 passive or a bonus'}</text>
      </g>}
    </svg>
    <div className="poe-hint">
      {reward && bandits ? <><strong>Bandits</strong><span>{banditRoute && route(act, banditRoute) + ' · '}{bandits.message}</span></>
        : encounter ? <><strong>{encounter.name}</strong><span>{route(act, encounter.via)}</span></>
        : target ? <><strong>{act.stops.includes(target) ? (target.utility ? 'Optional' : target === next ? 'Next' : 'Route') + ' · ' + (act.stops.indexOf(target) + 1) : target.msq ? 'Story' : 'Optional'}</strong>
        <span>{route(act, target.via)}</span></> : <><strong>{act.finish ? 'Story continues' : 'All stops complete'}</strong><span>{act.hint}</span>
        {act.finish && <button onClick={() => goTo(index + 1)}>Act {index + 2} →</button>}</>}
    </div>
  </section>
}

function withoutUtilities(act: Act): Act {
  const optional = act.stops.filter(stop => stop.utility)
  if (!optional.length) return act
  return {
    ...act,
    stops: act.stops.filter(stop => !stop.utility),
    routeNotes: [...(act.routeNotes ?? []), ...optional.map(stop => ({ ...stop, prize: stop.prize.replace('Optional · ', '') }))],
  }
}

export default function PoeCampaign({ game, acts: allActs, patch, children, walkthrough }: Campaign) {
  const key = 'poe' + game + '-campaign-' + patch
  const [reading, setReading] = useState(false)
  const [utilities, setUtilities] = useState(() => {
    try { return !walkthrough || localStorage.getItem(key + '-hideouts') !== 'off' } catch { return true }
  })
  const acts = useMemo(() => utilities ? allActs : allActs.map(withoutUtilities), [allActs, utilities])
  const total = acts.reduce((sum, act) => sum + act.stops.length, 0)
  const [{ done, choices, encounters }, setProgress] = useState(() => readProgress(key, allActs, game))
  const completed = acts.reduce((sum, act, i) => sum + act.stops.filter(stop => done.includes(i + stop.at)).length, 0)
  const [saved, setSaved] = useState(true)
  const [active, setActive] = useState(0)
  const [fit, setFit] = useState(false)
  const [card, setCard] = useState<Card | null>(null)
  const map = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const dismiss = useCallback(() => setCard(null), [])
  const resume = useRef(Math.max(0, acts.findIndex((act, i) => !!nextStop(act, i, done))))

  const resizeAct = useRef<number | null>(null)
  const advance = useRef<number | null>(null)
  const jumpY = useRef<number | null>(null)
  const goTo = useCallback((index: number) => {
    dismiss()
    const view = map.current
    const section = view?.querySelectorAll('section')[index]
    if (!view || !section || !bar.current) return
    window.scrollBy({ top: section.getBoundingClientRect().top - bar.current.offsetHeight, behavior: 'instant' })
    centerStop(view, section)
    if (section.querySelector('.poe-choice') && section.querySelector('.poe-pin[aria-current]')) revealNext(section, bar.current.offsetHeight)
    jumpY.current = window.scrollY
    setActive(index)
  }, [dismiss])

  useLayoutEffect(() => {
    if (resizeAct.current !== null) goTo(resizeAct.current)
    resizeAct.current = null
  }, [fit, reading, utilities, goTo])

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
        setActive(allActs.length - 1)
        return
      }
      const center = top + Math.min(window.innerHeight - top, sections[0].offsetHeight) / 2
      const index = sections.findIndex(el => el.getBoundingClientRect().bottom > center)
      setActive(index === -1 ? allActs.length - 1 : index)
    }
    track()
    window.addEventListener('scroll', track)
    window.addEventListener('resize', track)
    return () => {
      window.removeEventListener('scroll', track)
      window.removeEventListener('resize', track)
    }
  }, [allActs, goTo])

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

  useLayoutEffect(() => {
    const index = advance.current
    advance.current = null
    if (index === null || !bar.current) return
    const section = map.current?.querySelectorAll('section')[index]
    if (section) revealNext(section, bar.current.offsetHeight)
  }, [done])

  function update(ids: string[], plans = choices, checks = encounters) {
    const progress = { done: ids, choices: plans, encounters: checks }
    setProgress(progress)
    try {
      localStorage.setItem(key, JSON.stringify(progress))
      setSaved(true)
    } catch { setSaved(false) }
  }

  function choose(decision: Decision, index: number, plan: string) {
    const previous = choices[decision.id]
    if (previous && done.includes(index + decision.at)) return
    // Changing a plan only invalidates checks where Help and Kill swapped.
    const checks = previous
      ? encounters.filter(id => id !== index + previous && id !== index + plan)
      : encounters
    update(done, { ...choices, [decision.id]: plan }, checks)
  }

  function toggleEncounter(index: number, id: string) {
    const decision = acts[index].decision
    if (!decision || done.includes(index + decision.at)) return
    const entry = index + id
    if (encounters.includes(entry)) {
      update(done, choices, encounters.filter(check => check !== entry))
    } else {
      update(done, choices, [...encounters, entry])
    }
  }

  function toggle(index: number, id: string) {
    const stopId = index + id
    const removing = done.includes(stopId)
    const ids = removing ? done.filter(entry => entry !== stopId) : [...done, stopId]
    if (!reading && game === 1 && nextStop(acts[index], index, done)?.at === id) advance.current = index
    dismiss()
    const decision = acts[index].decision
    const checks = decision?.at === id && !removing
      ? [...new Set([...encounters, ...Object.keys(decision.locations).map(location => index + location)])]
      : encounters
    update(ids, choices, checks)
    // Keep the remaining story directions visible when the last reward comes before the boss.
    if (!reading && !removing && !acts[index].finish && !nextStop(acts[index], index, ids)) {
      const later = acts.findIndex((act, i) => i > index && nextStop(act, i, ids))
      if (later >= 0) {
        advance.current = null
        goTo(later)
      }
    }
  }

  const progress = { done, choices, encounters, toggle, toggleEncounter }
  return <main className={'tool-page poe poe' + game}>
    <div className="poe-bar" ref={bar}>
      <header className="poe-heading">
        <PageNavigation section={'Path of Exile ' + game} />
        <h1><span>PoE {game}</span> Campaign {game === 1 ? 'essentials' : 'route'}</h1>
        <b>Patch {patch}</b>
        {walkthrough && <div className="poe-views" role="group" aria-label="Campaign view">
          {['Map', 'Walkthrough'].map((label, i) => <button key={label} aria-pressed={reading === !!i}
            onClick={() => { if (reading !== !!i) { resizeAct.current = active; setReading(!!i) } }}>{label}</button>)}
        </div>}
        <div className="poe-progress"><strong aria-live="polite">{completed} / {total} stops</strong>
          <progress value={completed} max={total} aria-label="Total stops complete" />
        </div>
        {!reading && <button className="poe-fit" onClick={() => { resizeAct.current = active; setFit(!fit) }}>{fit ? 'Enlarge' : 'Fit map'}</button>}
      </header>
      <nav className="poe-acts" aria-label="Campaign acts">
        {acts.map((act, i) => <button key={act.name} aria-current={i === active ? 'step' : undefined} onClick={() => goTo(i)}>
          Act {i + 1}{!nextStop(act, i, done) && ' ✓'}<span>{landmark(act, game)}</span>
        </button>)}
      </nav>
      <div className="poe-legend">{!reading && <><span>Story path</span><span>Detour</span>
        <div className="poe-key"><svg width="16" height="16" viewBox="-10 -10 20 20"><MainQuestFlag /></svg>{game === 1 ? 'Main quest' : 'MSQ objective'}</div>
        <div className="poe-key"><svg width="14" height="16" viewBox="-7 -8 14 16"><Lock /></svg> Unlocks</div></>}
        <div className="poe-key"><svg width="16" height="16" viewBox="-10 -10 20 20"><Crown /></svg> Ascendancy
          {game === 1 && <TrialProgress acts={acts} done={done} />}
        </div>
        {walkthrough && <label className="poe-utilities"><input type="checkbox" checked={utilities} onChange={() => {
          resizeAct.current = active
          setUtilities(!utilities)
          try { localStorage.setItem(key + '-hideouts', utilities ? 'off' : 'on') } catch { setSaved(false) }
        }} />Hideout stops</label>}
        <div className="poe-warning">{reading ? 'Only rewards have checks. ↩ Return to a waypoint or junction.' : game === 1 ? 'Open a numbered stop to mark it done.' : 'Layouts vary. Follow zone names.'}</div>
        {!reading && <small>{game === 1 ? 'Right-click to toggle' : 'Hover for details · Click to pin · Right-click to complete'}</small>}
      </div>
    </div>
    <div className={'poe-scroll' + (reading ? ' reading' : fit ? ' fit' : '')} ref={map}>
      <div className="poe-atlas">
        {game === 2 && <img src="/images/poe2-atlas.svg" alt="" width="2400" height="6546" />}
        {acts.map((act, i) => {
          const props = { game, act, index: i, progress, choose, goTo, card: card?.index === i ? card : null, setCard }
          return reading && walkthrough ? <Walkthrough key={act.name} {...props} steps={walkthrough[i]} /> : <ActMap key={act.name} {...props} />
        })}
      </div>
    </div>
    {card && <StopCard game={game} act={acts[card.index]} card={card} progress={progress} dismiss={dismiss} />}
    <div className="poe-actions">
      <span>{saved ? 'Progress saves in this browser.' : 'Storage unavailable. Progress lasts until reload.'}</span>
      <button disabled={!done.length && !encounters.length && !Object.keys(choices).length} onClick={() => { if (window.confirm(game === 1 ? 'Clear all ten acts, bandit choices and encounter checks?' : 'Clear progress for all six acts?')) update([], {}, []) }}>Reset all</button>
    </div>
    <details className="poe-notes" open>
      <summary>Before maps · patch notes and checks</summary>
      {children}
    </details>
  </main>
}
