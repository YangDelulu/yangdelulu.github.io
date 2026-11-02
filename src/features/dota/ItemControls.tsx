import { itemBuffNames, value } from './model'
import type { Item, ItemState } from './model'
import { itemBuffTiming, timingLabel } from './buffTiming'
import type { TimingContext } from './buffTiming'

const attributes = ['Strength', 'Agility', 'Intelligence']
const shortAttributes = ['STR', 'AGI', 'INT']
const treadsIcons = ['power_treads_str', 'power_treads_agi', 'power_treads_int']

export function ItemIcon({ item, state }: { item: Item; state: ItemState }) {
  const name = item.key === 'power_treads' ? treadsIcons[state.treads] : item.key
  return <img className={item.key === 'power_treads' ? 'dota-treads-icon' : undefined} src={`https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/items/${name}.png`}
    alt="" loading="lazy" onLoad={event => { event.currentTarget.style.visibility = 'visible' }} onError={event => { event.currentTarget.style.visibility = 'hidden' }} />
}

export function ItemControls({ item, state, onChange, compact = false, timingContext }: {
  item: Item
  state: ItemState
  onChange: (state: ItemState) => void
  compact?: boolean
  timingContext?: TimingContext
}) {
  const buff = itemBuffNames[item.key]
  const timing = itemBuffTiming(item, timingContext)
  const timingText = timingLabel(timing)
  if (buff) return <button type="button" className={`dota-item-toggle${state.active ? ' dota-item-toggle--active' : ''}`}
    aria-label={`${item.name}: ${buff}`} aria-pressed={state.active}
    title={`${buff}: ${state.active ? 'active' : 'off'} | ${timingText}. ${timing?.note ?? ''} DPS uses the active effect, without cooldown averaging.`} onClick={() => onChange({ ...state, active: !state.active })}>
    <span aria-hidden="true">ϟ</span>{!compact && <span>{state.active ? 'On' : 'Off'}{timingText && ` | ${timingText}`}</span>}
  </button>
  if (item.key === 'power_treads') return <button type="button" className={`dota-treads dota-treads--${state.treads}`}
    aria-label={`Power Treads: ${attributes[state.treads]}. Click to cycle.`}
    title={`Power Treads: ${attributes[state.treads]}. Click to cycle.`}
    onClick={() => onChange({ ...state, treads: (state.treads + 1) % 3 })}>
    {shortAttributes[state.treads]} <span aria-hidden="true">↻</span>
  </button>
  if (item.key === 'desolator') return <label className="dota-desolator" title="Soul Stealer bonus damage from kills and assists">
    <span>+ damage</span><input aria-label="Desolator bonus damage" type="number" min={0} max={value(item, 'max_damage')} step={1}
      value={state.desolatorDamage} onChange={event => {
        const next = event.target.valueAsNumber
        if (Number.isFinite(next)) onChange({ ...state, desolatorDamage: Math.max(0, Math.min(value(item, 'max_damage'), Math.floor(next))) })
      }} />
  </label>
  return null
}
