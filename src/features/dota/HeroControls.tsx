import type { Hero, Item, Settings } from './model'
import { heroControls, rankLimit, talentLevel } from './heroEngine'
import type { HeroControl, HeroState } from './heroEngine'
import { heroModels } from './heroes'
import { talentLabel } from './heroPresentation'
import { heroSpells } from './spells'

const imageRoot = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/abilities/'

function Control({ control, hero, settings, scepter, onChange }: {
  control: HeroControl; hero: Hero; settings: Settings; scepter: boolean
  onChange: (key: string, value: number | boolean) => void
}) {
  const state = settings.heroState ?? {}
  const ability = hero.abilities.find(a => a.key === (control.ability ?? control.key))
  const limit = control.type === 'rank' ? rankLimit(hero, control.ability ?? control.key, settings.level, control) : control.max ?? 10000
  const talent = hero.talents.some(entry => entry.key === control.key)
  const unlock = talent ? talentLevel(hero, control.key) : control.type === 'toggle' ? control.min ?? 1 : 1
  const missingUpgrade = (control.requires === 'scepter' && !scepter) || (control.requires === 'shard' && !settings.shard)
  const locked = missingUpgrade || (control.unlockLevels?.[0] !== undefined && settings.level < control.unlockLevels[0])
    || settings.level < unlock
  const selected = state[control.key] ?? control.default ?? (control.type === 'toggle' ? false : 0)
  const label = talent ? `Level ${unlock}: ${talentLabel(hero, control.key)}` : control.label
  return <div className={`dota-hero-effect${locked || missingUpgrade ? ' dota-hero-effect--locked' : ''}`}>
    {control.type === 'toggle' ? <label className="dota-toggle"><input type="checkbox" checked={!locked && Boolean(selected)} disabled={locked}
      onChange={event => onChange(control.key, event.target.checked)} /><span>{label}</span></label>
      : <label className="dota-field"><span>{ability && <img src={`${imageRoot}${ability.key}.png`} alt="" loading="lazy" onError={event => { event.currentTarget.style.visibility = 'hidden' }} />}{label}</span>
        {control.type === 'rank' ? <select aria-label={label} disabled={locked || limit === 0} value={locked ? 0 : Math.min(limit, Number(selected))}
          onChange={event => onChange(control.key, Number(event.target.value))}>
          <option value={0}>{limit === 0 ? 'Not unlocked yet' : 'Not learned / off'}</option>
          {Array.from({ length: limit }, (_, index) => <option key={index + 1} value={index + 1}>Level {index + 1}</option>)}
        </select> : control.type === 'choice' ? <select aria-label={label} value={Number(selected)} disabled={locked} onChange={event => onChange(control.key, Number(event.target.value))}>
          {control.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select> : <input aria-label={label} type="number" value={Number(selected)} disabled={locked} min={control.min ?? 0} max={control.max ?? 10000} step={control.step ?? 1}
          onChange={event => {
            const value = event.target.valueAsNumber
            if (Number.isFinite(value)) onChange(control.key, Math.min(control.max ?? 10000, Math.max(control.min ?? 0, value)))
          }} />}
      </label>}
    {control.requires && <small className="dota-upgrade-requirement">{missingUpgrade ? 'Applies when purchased: ' : 'Requires '}{control.requires === 'shard' ? 'Aghanim’s Shard' : 'Scepter or Blessing'}</small>}
    {control.note && <small>{control.note}</small>}
  </div>
}

export function HeroControls({ hero, settings, inventory, onChange }: {
  hero: Hero; settings: Settings; inventory: Item[]; onChange: (state: HeroState) => void
}) {
  const controls = heroControls(hero)
  const model = heroModels[hero.key]
  const scepter = settings.scepterBlessing || inventory.some(item => item.key === 'ultimate_scepter')
  const update = (key: string, value: number | boolean) => onChange({ ...settings.heroState, [key]: value })
  const skills = controls.filter(control => !hero.talents.some(talent => talent.key === control.key) && !(control.type === 'rank' && heroSpells[hero.key]?.some(spec => (spec.rankAbility ?? spec.key) === (control.ability ?? control.key))))
  return <div className="dota-hero-effects">
    {skills.length > 0 ? <div className="dota-hero-effect-grid">{skills.map(control => <Control key={control.key} control={control} hero={hero} settings={settings} scepter={scepter} onChange={update} />)}</div>
      : <p className="dota-muted">No additional self-buff controls for this hero’s stationary attacks.</p>}
    <details className="dota-hero-assumptions"><summary>Attack assumptions</summary><p className="dota-muted">Ranks and buffs describe the attack window you want to compare. Buffs stay active; casting time, spell rotations, illusions, summons, and damage from being attacked are excluded.</p>
      {model?.notes?.map(note => <p className="dota-muted" key={note}>{note}</p>)}
    </details>
  </div>
}
