import type { Hero, Item, Result, Settings } from './model'
import { upgradeBuffs } from './upgradeBuffs'
import { heroBuffTiming, timingLabel } from './buffTiming'

export function UpgradeControls({ hero, itemKey, settings, onChange, compact = false, items = [], stats }: {
  hero: Hero; itemKey: string; settings: Settings; onChange: (settings: Settings) => void; compact?: boolean; items?: Item[]; stats?: Result
}) {
  const buffs = upgradeBuffs(hero, itemKey, settings)
  if (!buffs.length) return null
  return <span className="dota-upgrade-buffs">{buffs.map(buff => {
    const timing = heroBuffTiming(hero, buff.key, items, settings, stats, itemKey === 'aghanims_shard' ? 'shard' : 'scepter')
    const timingText = timingLabel(timing)
    return <button key={buff.key} type="button"
    className={`dota-item-toggle${buff.active && !buff.locked ? ' dota-item-toggle--active' : ''}`}
    disabled={buff.locked} aria-pressed={buff.active && !buff.locked}
    aria-label={`${itemKey === 'aghanims_shard' ? 'Shard' : 'Scepter'}: ${buff.label}`}
    title={`${buff.label}: ${buff.locked ? 'not unlocked at this level' : buff.active ? 'on' : 'off'}${timingText ? ` | ${timingText}` : ''}. Applies only with the upgrade. Shared with hero controls. ${buff.note} ${timing?.note ?? ''}`}
    onClick={() => onChange(buff.update(!buff.active))}>
    <span aria-hidden="true">ϟ</span>{!compact && <span>{buff.active ? 'On' : 'Off'}{timingText && ` | ${timingText}`}</span>}
  </button>})}</span>
}
