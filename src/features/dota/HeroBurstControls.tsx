import type { Hero, Item, Settings } from './model'
import type { BurstResult, BurstSettings } from './burst'
import { resolveSpellBuild, spellEnabled, spellOrder, spellOwned, spellRankLimit, spellSupportRanks } from './spellBuild'

export function HeroBurstControls({ hero, settings, inventory, burst, result, onChange }: {
  hero: Hero; settings: Settings; inventory: Item[]; burst: BurstSettings; result: BurstResult
  onChange: (next: BurstSettings) => void
}) {
  const specs = spellOrder(hero, burst)
  const { ranks } = resolveSpellBuild(hero, settings, burst, inventory)
  const inputs = [...new Map(specs.filter(s => spellEnabled(s, burst) && spellOwned(hero, s, settings, inventory)).flatMap(s => s.inputs ?? []).map(input => [input.key, input])).values()]
  const move = (index: number, direction: number) => {
    const order = specs.map(s => s.key)
    ;[order[index], order[index + direction]] = [order[index + direction], order[index]]
    onChange({ ...burst, order })
  }
  return <div className="dota-burst-controls">
    <div className="dota-section-title"><h2>Skills</h2><div className="dota-burst-window">
      <span>Duration</span><label><span className="sr-only">Burst window (seconds)</span><input type="number" min={0.1} max={120} step={0.01} value={result.window} onChange={event => {
        const window = event.target.valueAsNumber
        if (Number.isFinite(window)) onChange({ ...burst, window: Math.max(0.1, Math.min(120, window)) })
      }} /></label><span>seconds</span>
    </div></div>
    <p className="dota-burst-window-note">Default {result.defaultWindow}s · {result.windowReason}. Adjust to compare a longer or shorter fight.</p>
    <div className="dota-burst-spells">{specs.map((spec, index) => {
      const ability = hero.abilities.find(a => a.key === spec.key)
      if (!ability) return null
      const owned = spellOwned(hero, spec, settings, inventory)
      const learnedAbility = hero.abilities.find(a => a.key === (spec.rankAbility ?? spec.key))
      const canLearn = !(learnedAbility?.grantedByScepter && !settings.scepterBlessing && !inventory.some(i => i.key === 'ultimate_scepter')) && !(learnedAbility?.grantedByShard && !settings.shard)
      const limit = spellRankLimit(hero, spec, settings.level)
      const requires = spec.requires ?? (ability.grantedByScepter ? 'scepter' : ability.grantedByShard ? 'shard' : undefined)
      return <div className={`dota-burst-spell${!owned ? ' dota-burst-spell--locked' : ''}`} key={spec.key}>
        <label className="dota-toggle"><input type="checkbox" aria-label={`Cast ${ability.name}`} checked={owned && limit > 0 && spellEnabled(spec, burst)} disabled={!owned || limit === 0} onChange={event => onChange({ ...burst, disabled: { ...burst.disabled, [spec.key]: !event.target.checked } })} />
          <img src={`https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/abilities/${spec.key}.png`} alt="" loading="lazy" /><span>{ability.name}</span></label>
        <div className="dota-burst-rank"><select aria-label={`${ability.name} level`} disabled={!canLearn || limit === 0} value={burst.ranks[spec.rankAbility ?? spec.key] ?? 'auto'} onChange={event => onChange({ ...burst, ranks: { ...burst.ranks, [spec.rankAbility ?? spec.key]: event.target.value === 'auto' ? undefined : Number(event.target.value) } })}>
          <option value="auto">Auto · {ranks[spec.key] ? `level ${ranks[spec.key]}` : 'unlearned'}</option>
          {Array.from({ length: limit + 1 }, (_, rank) => <option key={rank} value={rank}>{rank ? `Level ${rank}` : 'Not learned'}</option>)}
        </select><button type="button" disabled={index === 0} aria-label={`Cast ${ability.name} earlier`} onClick={() => move(index, -1)}>←</button><button type="button" disabled={index === specs.length - 1} aria-label={`Cast ${ability.name} later`} onClick={() => move(index, 1)}>→</button></div>
        {requires && <small className="dota-upgrade-requirement">Requires {requires === 'scepter' ? 'Scepter or Blessing' : 'Aghanim’s Shard'}</small>}
        {spec.unsupported && <small className="dota-spell-caution">{typeof spec.unsupported === 'string' ? 'Timing/effect not modeled' : 'Conditional support · see breakdown'}</small>}
      </div>
    })}</div>
    {!specs.length && <p className="dota-muted">No standalone damaging casts for this stationary, single-hero scenario. Set local attack buffs below.</p>}
    {spellSupportRanks(hero).length > 0 && <div className="dota-burst-options">{spellSupportRanks(hero).map(spec => <label className="dota-field" key={spec.key}><span>{hero.abilities.find(a => a.key === spec.key)?.name} level</span><select value={burst.ranks[spec.key] ?? 'auto'} onChange={event => onChange({ ...burst, ranks: { ...burst.ranks, [spec.rankAbility ?? spec.key]: event.target.value === 'auto' ? undefined : Number(event.target.value) } })}><option value="auto">Auto · level {ranks[spec.key]}</option>{Array.from({ length: spellRankLimit(hero, spec, settings.level) + 1 }, (_, rank) => <option key={rank} value={rank}>{rank ? `Level ${rank}` : 'Not learned'}</option>)}</select></label>)}</div>}
    <p className="dota-muted">Cast in order, then recast as cooldowns and charges allow. Attack between casts; channels occupy their full duration. Selected local buffs and debuffs stay active. Caster mana is unlimited.</p>
    {result.warnings.length > 0 && <div className="dota-warning" role="status"><strong>Burst comparisons paused for selected unverified effects.</strong>{result.warnings.map(warning => <p key={warning}>{warning}</p>)}</div>}
    <details className="dota-burst-details"><summary>Distance, spell conditions &amp; damage breakdown</summary>
      <div className="dota-burst-options"><label className="dota-field"><span>Target distance</span><input type="number" min={0} max={600} value={burst.distance} onChange={event => {
        if (Number.isFinite(event.target.valueAsNumber)) onChange({ ...burst, distance: Math.max(0, Math.min(600, event.target.valueAsNumber)) })
      }} /></label>{inputs.map(input => <label className="dota-field" key={input.key}><span>{input.label}</span><input type="number" disabled={input.requires === 'shard' ? !settings.shard : input.requires === 'scepter' ? !settings.scepterBlessing && !inventory.some(i => i.key === 'ultimate_scepter') : false} min={input.min} max={input.max} step={input.step ?? 1} value={burst.params?.[input.key] ?? input.default} onChange={event => {
        if (Number.isFinite(event.target.valueAsNumber)) onChange({ ...burst, params: { ...burst.params, [input.key]: Math.max(input.min, Math.min(input.max, event.target.valueAsNumber)) } })
      }} /></label>)}</div>
      <p className="dota-muted">{result.spells.toFixed(1)} spells + {result.attacks.toFixed(1)} attacks/on-hit effects + {result.items.toFixed(1)} item/held effects · {result.attackCount} attacks land · {result.mana.toFixed(0)} mana to cast.</p>
      <p className="dota-muted">Auto ranks reserve selected local attack skills and attributes, then prioritize ultimates and combo order. Talents use separate points. Target health, mana and stacks are fixed scenario inputs, not a kill simulation. Expected crits/procs are used; turn time and target movement are excluded. Unknown cast timing uses a 3s default and zero cast delay in the estimate.</p>
      {result.notes.map(note => <p className="dota-muted" key={note}>{note}</p>)}
      <ol className="dota-burst-events">{result.events.map(event => <li key={event.id}><time>{event.time.toFixed(2)}s</time><span>{event.source}</span><strong>{event.damage.toFixed(1)}</strong></li>)}</ol>
    </details>
  </div>
}
