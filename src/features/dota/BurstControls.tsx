import { basicRankLimit, ultimateRankLimit } from './model'
import type { Hero, Settings } from './model'
import { linaRanks, linaSpellOrder } from './burst'
import type { BurstResult, BurstSettings } from './burst'

export function BurstControls({ hero, settings, burst, result, onChange }: {
  hero: Hero; settings: Settings; burst: BurstSettings; result: BurstResult; onChange: (next: BurstSettings) => void
}) {
  const { ranks } = linaRanks(hero, settings, burst)
  const order = linaSpellOrder(hero, burst)
  return <div className="dota-burst-controls">
    <div className="dota-section-title"><h2>Skills</h2><div className="dota-burst-window">
      <span>Duration</span><label><span className="sr-only">Burst window (seconds)</span><input type="number" min={0.1} max={120} step={0.01} value={result.window} onChange={event => {
        const window = event.target.valueAsNumber
        if (Number.isFinite(window)) onChange({ ...burst, window: Math.min(120, Math.max(0.1, window)) })
      }} /></label><span>seconds</span>
    </div></div>
    <p className="dota-burst-window-note">Default {result.defaultWindow}s · {result.windowReason}. Adjust to compare a longer or shorter fight.</p>
    <div className="dota-burst-spells">{order.map((key, index) => {
      const ability = hero.abilities.find(a => a.key === key)!
      const limit = key === 'lina_laguna_blade' ? ultimateRankLimit(settings.level) : basicRankLimit(settings.level)
      return <div className="dota-burst-spell" key={key}>
        <label className="dota-toggle"><input type="checkbox" aria-label={`Cast ${ability.name}`} checked={!burst.disabled[key]} onChange={event => onChange({ ...burst, disabled: { ...burst.disabled, [key]: !event.target.checked } })} />
          <img src={`https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/abilities/${key}.png`} alt="" /><span>{ability.name}</span></label>
        <div className="dota-burst-rank"><select aria-label={`${ability.name} level`} value={burst.ranks[key] ?? 'auto'} onChange={event => onChange({ ...burst, ranks: { ...burst.ranks, [key]: event.target.value === 'auto' ? undefined : Number(event.target.value) } })}>
          <option value="auto">Auto · {ranks[key] ? `level ${ranks[key]}` : 'unlearned'}</option>
          {Array.from({ length: limit + 1 }, (_, rank) => <option key={rank} value={rank}>{rank ? `Level ${rank}` : 'Not learned'}</option>)}
        </select>
        <button type="button" disabled={index === 0} aria-label={`Cast ${ability.name} earlier`} title="Move earlier" onClick={() => {
          const next = [...order]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; onChange({ ...burst, order: next })
        }}>←</button>
        <button type="button" disabled={index === order.length - 1} aria-label={`Cast ${ability.name} later`} title="Move later" onClick={() => {
          const next = [...order]; [next[index], next[index + 1]] = [next[index + 1], next[index]]; onChange({ ...burst, order: next })
        }}>→</button></div>
      </div>
    })}</div>
    <p className="dota-muted">Cast left to right, then recast as cooldowns allow. Attack between casts. Only damage landing before {result.window}s counts; caster mana is unlimited.</p>
    {result.warnings.length > 0 && <div className="dota-warning" role="status"><strong>Burst comparisons paused; right-click comparisons remain separate.</strong>{result.warnings.map(warning => <p key={warning}>{warning}</p>)}</div>}
    <details className="dota-burst-details"><summary>Distance &amp; damage breakdown</summary>
      <div className="dota-burst-options"><label className="dota-field"><span>Target distance</span><input type="number" min={0} max={600} step={25} value={burst.distance} onChange={event => {
        const distance = event.target.valueAsNumber
        if (Number.isFinite(distance)) onChange({ ...burst, distance: Math.max(0, Math.min(600, distance)) })
      }} /></label></div>
      <p className="dota-muted">{result.spells.toFixed(1)} spells + {result.attacks.toFixed(1)} attacks + {result.items.toFixed(1)} item effects · {result.attackCount} attacks land · {result.mana.toFixed(0)} mana to cast.</p>
      <p className="dota-muted">Auto ranks spend remaining points on Laguna, Dragon Slave, then Light Strike Array after your Fiery Soul and attribute points. Talents use separate points. Unchecking a spell skips its cast without unlearning it.</p>
      <p className="dota-muted">Start facing a stationary target, with selected buffs/stacks and armor reductions already active. Cast backswing is canceled; projectile travel uses target distance. Spell hits add Fiery Soul stacks; Shard grants supercharge on Laguna cast. Dagon fires at the start and again when ready between spell casts. Spell cooldowns begin on release; ready spells follow the displayed order. Selected buffs stay active, while newly gained Fiery Soul stacks and Shard supercharge expire normally. Crits and random item procs use expected damage. Radiance uses averaged burn. Right-click DPS shows selected held buffs, not a simulated continuation after the combo.</p>
      {result.notes.map(note => <p className="dota-muted" key={note}>{note}</p>)}
      <ol className="dota-burst-events">{result.events.map(event => <li key={`${event.time}:${event.source}`}><time>{event.time.toFixed(2)}s</time><span>{event.source}</span><strong>{event.damage.toFixed(1)}</strong></li>)}</ol>
    </details>
  </div>
}
