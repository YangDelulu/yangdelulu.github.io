import { useState } from 'react'
import { farmRate } from './model'
import type { Plan } from './model'

function NumberSetting({ label, name, value, min, max, onChange }: {
  label: string; name: string; value: number; min: number; max: number; onChange: (value: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const text = draft ?? String(value)
  const number = Number(text)
  const valid = text.trim() !== '' && Number.isInteger(number) && number >= min && number <= max
  const id = `dl-setting-${name.toLowerCase().replaceAll(' ', '-')}`
  return <div className="dl-number-setting"><label htmlFor={id}>{label}<input id={id} aria-label={name} type="number" min={min} max={max} step="1" value={text} aria-invalid={!valid} aria-describedby={!valid ? `${id}-error` : undefined}
    onChange={event => {
      const next = event.target.value, parsed = Number(next)
      setDraft(next)
      if (next.trim() && Number.isInteger(parsed) && parsed >= min && parsed <= max) onChange(parsed)
    }} onBlur={() => setDraft(null)} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }} /></label>
    {!valid && <small id={`${id}-error`} role="status">Enter a whole number from {min.toLocaleString()} to {max.toLocaleString()}.</small>}
  </div>
}

export default function BuildSettings({ plan, onUpdate }: { plan: Plan; onUpdate: (plan: Plan) => void }) {
  return <section className="dl-panel dl-build-settings" aria-labelledby="dl-settings-title"><h2 id="dl-settings-title">Build settings</h2>
    <NumberSetting label="Opening wallet" name="Opening wallet" value={plan.openingWallet} min={0} max={1_000_000} onChange={openingWallet => onUpdate({ ...plan, openingWallet })} />
    <NumberSetting label="Estimated souls / min" name="Estimated farm souls per minute" value={farmRate(plan)} min={1} max={10000} onChange={farmSoulsPerMinute => onUpdate({ ...plan, farmSoulsPerMinute })} />
    <p>Starting currency adds no XP. Farm rate estimates egg age, assuming you stay alive.</p>
  </section>
}
