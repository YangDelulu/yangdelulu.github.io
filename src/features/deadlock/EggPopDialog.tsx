import { useEffect, useRef, useState } from 'react'
import GameIcon from './GameIcon'
import { defaultEggPayout, eggEconomy, eggKey, newEggPop, farmRate, timeline } from './model'
import type { Dataset, EggPop, Plan } from './model'

const holdTime = (seconds: number) => `${Math.floor((seconds + 1e-8) / 60)}:${Math.floor((seconds + 1e-8) % 60).toString().padStart(2, '0')}`
const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })

export default function EggPopDialog({ data, plan, index, onApply, onClose }: {
  data: Dataset; plan: Plan; index: number; onApply: (plan: Plan) => void; onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const holdInput = useRef<HTMLInputElement>(null)
  const original = index < 0 ? newEggPop(data) : plan.steps[index] as EggPop
  const [minutes, setMinutes] = useState(String(original.minHoldSeconds / 60))
  const [includeBaseXp, setIncludeBaseXp] = useState(original.includeBaseXp)
  const economy = eggEconomy(data)
  const valid = minutes.trim() !== '' && Number.isFinite(Number(minutes)) && Number(minutes) >= 0 && Number(minutes) <= 120
  const step: EggPop = { ...original, minHoldSeconds: valid ? Math.round(Number(minutes) * 60) : 0, includeBaseXp }
  const next = { ...plan, steps: index < 0 ? [...plan.steps, step] : plan.steps.map((s, i) => i === index ? step : s) }
  const preview = timeline(next, data).rows[index < 0 ? plan.steps.length : index]
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    holdInput.current?.focus()
    return () => element?.close()
  }, [])
  return <dialog ref={dialog} className="dl-dialog dl-egg-dialog" aria-label="Configure egg pop" onCancel={event => { event.preventDefault(); dialog.current?.close() }} onClose={onClose}>
    <div className="dl-section-heading"><div className="dl-dialog-title"><GameIcon kind="items" id={eggKey} name="Golden Goose Egg" /><h2>Egg pop</h2></div><button aria-label="Close egg pop settings" onClick={() => dialog.current?.close()}>×</button></div>
    <p>Drag this event along your build. The egg’s age and payout recalculate from its purchase to its pop.</p>
    <form onSubmit={event => { event.preventDefault(); if (valid && !preview.error && plan.steps.length + Number(index < 0) <= 100) { onApply(next); dialog.current?.close() } }}>
      <label>Minimum hold time (minutes)<input ref={holdInput} aria-label="Minimum egg hold minutes" type="number" min="0" max="120" step="any" required value={minutes} onChange={event => setMinutes(event.target.value)} /></label>
      {index < 0 && <p className="dl-footnote">New pops default to a {fmt(defaultEggPayout)}-soul payout. Later placement can grow the egg further; edit the hold time for an earlier pop.</p>}
      <p className="dl-footnote">0 uses its position in the build. A minimum hold delays earlier pops and farms souls while waiting. Age assumes you stay alive, at {fmt(farmRate(plan))} souls/min; change that estimate in Build settings.</p>
      {preview.hatch && <div className="dl-egg-preview" aria-live="polite"><div><span>Estimated time held</span><strong>{holdTime(preview.hatch.heldSeconds)}</strong><small>Assumes alive throughout</small></div><div><span>Expected farming while held</span><strong>{fmt(preview.hatch.farmedSouls)} souls</strong><small>At {fmt(farmRate(plan))} souls/min</small></div><div><span>Souls paid out</span><strong>+{fmt(preview.hatch.payout)}</strong><small>{fmt(economy!.base)} base + {fmt(preview.hatch.accrued)} accrued</small></div><div><span>Souls toward levels</span><strong>+{fmt(preview.hatch.xp)}</strong><small>Level {preview.trigger.progression.level} → {preview.progression.level} · {preview.skills.remaining} AP left</small></div></div>}
      {preview.error && <p role="status" className="dl-error">{preview.error}. Place the pop after buying the egg.</p>}
      <p className="dl-footnote">Popping consumes the egg and removes its Spirit investment bonus. Random permanent buffs are excluded from stat totals.</p>
      <details><summary>Level accounting · base value unverified</summary><p className="dl-footnote">Accrued souls advance levels on pop. The initial {fmt(economy?.base ?? 0)} is treated as a refund by default; its XP behavior has not been verified in the game client.</p><label className="dl-checkbox"><input type="checkbox" checked={includeBaseXp} onChange={event => setIncludeBaseXp(event.target.checked)} />Also count the initial {fmt(economy?.base ?? 0)} toward levels</label></details>
      <button type="submit" disabled={!valid || !!preview.error || plan.steps.length + Number(index < 0) > 100}>{index < 0 ? 'Add egg pop' : 'Save egg pop'}</button>
    </form>
  </dialog>
}
