import { Fragment, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import AbilityMilestone from './AbilityMilestones'
import GameIcon, { CategoryIcon } from './GameIcon'
import { categories, categoryNames, eggEconomy, eggKey, trophyIncomeNote, moveTimelineStep } from './model'
import type { Dataset, Plan, Skills, Step, timeline } from './model'

type Result = ReturnType<typeof timeline>
type Target = { index: number; souls?: number }
type Drag = { from: number; target: Target | null; keyboard: boolean; plan: Plan }
const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })
const holdTime = (seconds: number) => `${Math.floor((seconds + 1e-8) / 60)}:${Math.floor((seconds + 1e-8) % 60).toString().padStart(2, '0')}`
const key = (target: Target) => `${target.index}:${target.souls ?? ''}`
function readTarget(value: string): Target {
  const [index, souls] = value.split(':')
  return { index: Number(index), ...(souls ? { souls: Number(souls) } : {}) }
}

export default function PurchaseTimeline({ data, plan, result, allSkills, selected, onSelect, onUpdate, onShop, onEggPop }: {
  data: Dataset; plan: Plan; result: Result; allSkills: Skills; selected: number | null
  onSelect: (index: number) => void; onUpdate: (plan: Plan) => void; onShop: () => void; onEggPop: (index: number) => void
}) {
  const { hero } = result
  const [pendingDrag, setDrag] = useState<Drag | null>(null)
  // A build edit invalidates the row indices captured when a move began.
  const drag = pendingDrag?.plan === plan ? pendingDrag : null
  const [announcement, setAnnouncement] = useState('')
  const [waitAt, setWaitAt] = useState('')
  const root = useRef<HTMLElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const pointer = useRef<{ id: number; from: number; x: number; y: number; startX: number; startY: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const future = allSkills.events.slice(result.final.skills.events.length)

  function setActive(next: Drag | null) { dragRef.current = next; setDrag(next) }
  function targetAt(x: number, y: number): Target | null {
    const element = document.elementFromPoint(x, y)
    const marked = element?.closest<HTMLElement>('[data-dl-drop]')
    if (marked && root.current?.contains(marked)) return readTarget(marked.dataset.dlDrop!)
    const row = element?.closest<HTMLElement>('[data-dl-row]')
    if (!row || !root.current?.contains(row)) return null
    const rect = row.getBoundingClientRect()
    return { index: Number(row.dataset.dlRow) + Number(y > rect.top + rect.height / 2) }
  }
  function hover(target: Target | null) {
    const active = dragRef.current
    if (active && active.plan !== plan) { cancel(); return }
    if (active && (target ? key(target) : '') !== (active.target ? key(active.target) : '')) setActive({ ...active, target })
  }
  function cancel() { pointer.current = null; setActive(null); setAnnouncement('Move cancelled.') }
  function commit(target: Target) {
    const active = dragRef.current
    if (!active) return
    if (active.plan !== plan) { cancel(); return }
    const next = moveTimelineStep(plan, active.from, target.index, target.souls)
    const index = target.index - Number(active.from < target.index)
    const row = result.rows[active.from]
    const name = row.step.kind === 'egg' ? 'Egg pop' : row.item?.name ?? 'Saving checkpoint'
    pointer.current = null; setActive(null); onUpdate(next)
    setAnnouncement(`${name} moved to position ${index + 1}${target.souls !== undefined ? `, minimum ${fmt(target.souls)} souls; purchases use their earliest affordable timing` : ', timing recalculated'}.`)
    requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>(`[data-dl-move="${index}"]`)?.focus({ preventScroll: true }))
  }
  function pointerDown(event: PointerEvent<HTMLDivElement>, from: number) {
    if (event.button !== 0 || (event.target as HTMLElement).closest('.dl-remove-step, .dl-egg-edit')) return
    if (event.pointerType !== 'mouse' && !(event.target as HTMLElement).closest('.dl-drag-handle')) return
    if (dragRef.current) cancel()
    pointer.current = { id: event.pointerId, from, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false }
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = pointer.current
    if (!current || event.pointerId !== current.id) return
    current.x = event.clientX; current.y = event.clientY
    if (ghost.current) ghost.current.style.transform = `translate(${current.x + 12}px, ${current.y + 12}px)`
    if (!current.moved && Math.hypot(current.x - current.startX, current.y - current.startY) < 6) return
    event.preventDefault()
    if (!current.moved) {
      current.moved = true
      event.currentTarget.setPointerCapture(event.pointerId)
      setActive({ from: current.from, target: null, keyboard: false, plan })
      setAnnouncement('Moving purchase. Drop between items or on an ability milestone. Escape cancels.')
    }
    hover(targetAt(current.x, current.y))
  }
  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const current = pointer.current
    if (!current || current.id !== event.pointerId) return
    if (current.moved) {
      suppressClick.current = true
      const target = targetAt(event.clientX, event.clientY)
      if (target) commit(target)
      else cancel()
      setTimeout(() => { suppressClick.current = false }, 0)
    }
    pointer.current = null
  }
  function keyboardMove(event: KeyboardEvent<HTMLButtonElement>, from: number) {
    const active = dragRef.current?.plan === plan ? dragRef.current : null
    if (!active) {
      if (event.key !== ' ' && event.key !== 'Enter') return
      event.preventDefault()
      setActive({ from, target: { index: from }, keyboard: true, plan })
      setAnnouncement('Purchase picked up. Arrow keys choose a position or ability milestone; Enter drops; Escape cancels.')
      return
    }
    if (event.key === 'Escape') { event.preventDefault(); cancel(); return }
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (active.target) commit(active.target); return }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const nodes = [...(root.current?.querySelectorAll<HTMLElement>('[data-dl-drop]') ?? [])]
    const targets = nodes.filter((node, i) => nodes.findIndex(other => other.dataset.dlDrop === node.dataset.dlDrop) === i)
    const current = targets.findIndex(node => node.dataset.dlDrop === (active.target ? key(active.target) : ''))
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? targets.length - 1 : Math.max(0, Math.min(targets.length - 1, current + (event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1)))
    const node = targets[next]
    if (node) {
      const target = readTarget(node.dataset.dlDrop!)
      hover(target); node.scrollIntoView({ block: 'nearest' })
      setAnnouncement(target.souls !== undefined ? `Align at ${fmt(target.souls)} souls.` : `Move to position ${target.index + 1}.`)
    }
  }

  useEffect(() => {
    if (!drag || drag.keyboard) return
    let frame: number
    function scroll() {
      const current = pointer.current, container = list.current
      if (current && container) {
        if (current.y < 35) window.scrollBy(0, -8)
        else if (current.y > window.innerHeight - 35) window.scrollBy(0, 8)
        const rect = container.getBoundingClientRect()
        if (current.x >= rect.left && current.x <= rect.right && current.y >= rect.top - 20 && current.y <= rect.bottom + 20) {
          const amount = current.y < rect.top + 35 ? -8 : current.y > rect.bottom - 35 ? 8 : 0
          if (amount) container.scrollTop += amount
        }
      }
      frame = requestAnimationFrame(scroll)
    }
    frame = requestAnimationFrame(scroll)
    return () => cancelAnimationFrame(frame)
  }, [drag])

  function dropGap(index: number) {
    const target = { index }
    return <li className={`dl-drop-gap ${drag?.target && key(drag.target) === key(target) ? 'dl-drop-active' : ''}`} data-dl-drop={key(target)} aria-hidden={!drag}>
      {drag && <button onClick={() => commit(target)} tabIndex={-1}>Drop here · recalculate timing</button>}
    </li>
  }
  function milestones(events: Skills['events'], index: number) {
    return events.map(event => <li className="dl-ability-event" key={`${event.slot}-${event.tier}`} data-event-souls={event.souls}>
      <AbilityMilestone hero={hero} event={event} dropIndex={index} activeTarget={drag?.target ? key(drag.target) : null} />
    </li>)
  }
  function append(step: Step) { if (plan.steps.length < 100) onUpdate({ ...plan, steps: [...plan.steps, step] }) }

  return <section ref={root} className={`dl-panel dl-build ${drag ? 'dl-is-dragging' : ''}`} aria-labelledby="dl-build-title" onKeyDown={event => { if (event.key === 'Escape' && dragRef.current) { event.preventDefault(); cancel() } }}>
    {drag && !drag.keyboard && pointer.current && <div ref={ghost} className="dl-drag-ghost" aria-hidden="true" style={{ transform: `translate(${pointer.current.x + 12}px, ${pointer.current.y + 12}px)` }}>{result.rows[drag.from].step.kind === 'egg' ? 'Egg pop' : result.rows[drag.from].item?.name ?? 'Saving checkpoint'}</div>}
    <div className="dl-section-heading"><h2 id="dl-build-title">Purchase timeline <span>{plan.steps.length}</span></h2><button className="dl-text-button" aria-pressed={selected === -1} onClick={() => onSelect(-1)}>Starting state</button></div>
    <p className="dl-section-hint">Drag items to reorder. Drop on an ability card to match its souls.</p>
    {result.final.owned.includes(eggKey) && eggEconomy(data) && <button className="dl-add-egg" disabled={plan.steps.length >= 100} onClick={() => onEggPop(-1)}>+ Plan egg pop</button>}
    {plan.steps.some(s => s.kind === 'buy' && s.item === 'upgrade_trophy_collector') && <p className="dl-income-note">{trophyIncomeNote(data)}</p>}
    <p className="dl-sr-only" id="dl-drag-help">Drag to reorder, or press Space to pick up, arrow keys to choose a position or ability milestone, Enter to drop, Escape to cancel.</p>
    <p className="dl-sr-only" role="status" aria-live="polite">{announcement}</p>
    {!result.rows.length && <div className="dl-empty-build"><span aria-hidden="true">↗</span><strong>Your build starts in the shop</strong><p>Buy an item to see its earned souls, level and available points here.</p><button className="dl-mobile-shop-link" onClick={onShop}>Open shop →</button></div>}
    <ol ref={list} className="dl-timeline" aria-label="Purchase timeline">{milestones(result.initial.skills.events, 0)}{result.rows.map(row => <Fragment key={row.index}>
      {dropGap(row.index)}
      {milestones(row.events.filter(event => event.souls <= row.trigger.souls), row.index)}
      <li data-dl-row={row.index} data-event-souls={row.souls} className={`dl-purchase-row ${selected === row.index || (selected === null && row.index === result.rows.length - 1) ? 'dl-selected' : ''} ${row.error ? 'dl-invalid' : ''} ${drag?.from === row.index ? 'dl-drag-source' : ''}`}>
        <div className="dl-row-top" onPointerDown={event => pointerDown(event, row.index)} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={cancel} onDragStart={event => event.preventDefault()} onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation() } }}>
          <button className="dl-drag-handle" data-dl-move={row.index} aria-label={`Move ${row.step.kind === 'egg' ? 'Egg pop' : row.item?.name ?? 'saving checkpoint'}, step ${row.index + 1}`} aria-describedby="dl-drag-help" aria-pressed={drag?.from === row.index} title="Drag to move · Space for keyboard controls" onKeyDown={event => keyboardMove(event, row.index)}><span aria-hidden="true">⠿</span></button>
          <button className="dl-checkpoint" aria-pressed={selected === row.index || (selected === null && row.index === result.rows.length - 1)} onClick={() => onSelect(row.index)} title={`${row.skills.remaining} AP left${row.consumed.length ? ` · Replaces ${row.consumed.map(k => data.items.find(i => i.key === k)!.name).join(', ')}` : ''}`}>
            {row.item ? <span className={`dl-timeline-icon dl-${row.item.category}`}><GameIcon kind="items" id={row.item.key} name={row.item.name} /></span> : <span className="dl-save-icon" aria-hidden="true">◷</span>}
            <span className="dl-step-title"><strong>{row.step.kind === 'egg' || row.hatch ? 'Egg pop' : row.step.kind === 'wait' ? 'Save souls' : `${row.step.kind === 'sell' ? 'Sell ' : ''}${row.item?.name ?? 'Unavailable item'}`}</strong><small>{row.hatch ? `+${fmt(row.hatch.payout)} souls · ${fmt(row.hatch.xp)} toward levels` : row.step.kind === 'buy' ? `${fmt(row.cost)} paid` : row.step.kind === 'sell' ? 'Refund' : row.step.kind === 'egg' ? 'Not hatched' : 'Saving checkpoint'}{row.step.kind === 'buy' && row.step.atSouls > 0 && <span className="dl-timing-pin"> · ≥{fmt(row.step.atSouls)}</span>}</small>{row.hatch && <small className="dl-egg-expectation">Held {holdTime(row.hatch.heldSeconds)} · expects {fmt(row.hatch.farmedSouls)} souls farmed</small>}</span>
            <span className="dl-step-level"><b>{fmt(row.souls)}</b><small>souls · L{row.progression.level}</small></span>
          </button>{row.step.kind === 'egg' && <button className="dl-egg-edit dl-text-button" aria-label={`Configure egg pop, step ${row.index + 1}`} onClick={() => onEggPop(row.index)}>Edit</button>}<button className="dl-remove-step" aria-label={`Remove step ${row.index + 1}`} onClick={() => onUpdate({ ...plan, steps: plan.steps.filter((_, i) => i !== row.index) })}>×</button>
        </div>
        {row.error && <p role="status" className="dl-error">{row.error}. Drag to reorder or remove this step.</p>}
      </li>
      {milestones(row.events.filter(event => event.souls > row.trigger.souls).map(event => ({ ...event, souls: row.souls })), row.index + 1)}
      {categories.filter(cat => row.before.investment[cat].bonus !== row.investment[cat].bonus).map(cat => <li className={`dl-investment-event dl-${cat}`} key={cat} aria-label={`${categoryNames[cat]} purchase bonus milestone`} data-event-souls={row.souls} data-dl-drop={key({ index: row.index + 1, souls: row.souls })}>
        <CategoryIcon category={cat} /><span>{categoryNames[cat]} bonus <b>+{fmt(row.investment[cat].bonus)}{cat !== 'spirit' && '%'}</b></span><small>{fmt(row.souls)} souls</small>
      </li>)}
    </Fragment>)}{result.rows.length > 0 && dropGap(result.rows.length)}</ol>
    {drag && future.length > 0 && <div className="dl-future-spikes"><p>Drop on an upcoming ability spike</p><div>{future.map(event => {
      const target = { index: plan.steps.length, souls: event.souls }
      const ability = hero.abilities[event.slot]
      return <button key={`${event.slot}-${event.tier}`} data-dl-drop={key(target)} className={drag.target && key(drag.target) === key(target) ? 'dl-drop-active' : ''} onClick={() => commit(target)} aria-label={`Align purchase to ${ability.name} ${event.kind === 'unlock' ? 'unlock' : `tier ${event.tier}`} at ${fmt(event.souls)} souls`}><GameIcon kind="abilities" id={ability.key} name={ability.name} /><span>{ability.name} {event.kind === 'unlock' ? 'unlock' : `T${event.tier}`}<small>{fmt(event.souls)} souls · L{event.level}</small></span></button>
    })}</div></div>}
    <details className="dl-saving"><summary>+ Add a saving checkpoint</summary><form className="dl-wait" onSubmit={event => { event.preventDefault(); const target = Number(waitAt); if (Number.isInteger(target) && target > result.final.souls && target <= 1_000_000) { append({ kind: 'wait', atSouls: target }); setWaitAt('') } }}><label>Earned souls<input aria-label="Save until souls" type="number" min={result.final.souls + 1} max="1000000" step="1" placeholder="e.g. 6000" required value={waitAt} onChange={event => setWaitAt(event.target.value)} /></label><button disabled={plan.steps.length >= 100}>Add checkpoint</button>{result.final.progression.next && <button type="button" disabled={plan.steps.length >= 100} onClick={() => append({ kind: 'wait', atSouls: result.final.progression.next!.souls })}>Next level · {fmt(result.final.progression.next.souls)}</button>}</form></details>
  </section>
}
