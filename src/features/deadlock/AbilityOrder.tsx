import GameIcon from './GameIcon'
import type { Hero, Plan, Skills } from './model'

const compact = (n: number) => n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(n)
const columns = Array.from({ length: 16 }, (_, i) => i)

export default function AbilityOrder({ hero, plan, skills, fullSkills, costs, onAdd, onUndo, onInspect }: {
  hero: Hero; plan: Plan; skills: Skills; fullSkills: Skills; costs: number[]
  onAdd: (slot: number) => void; onUndo: (index: number) => void; onInspect: (slot: number) => void
}) {
  const order = plan.abilityOrder ?? []
  const nextEvent = fullSkills.events[skills.events.length]
  return <section className="dl-panel dl-skills" aria-labelledby="dl-skills-title">
    <div className="dl-section-heading"><h2 id="dl-skills-title">Ability order</h2><span className="dl-order-count">{order.length} / 16 planned</span></div>
    <p className="dl-section-hint">Click <b>+</b> to unlock or upgrade; choices sort to their earliest level. Click a filled cell to undo it and everything after it. Click an ability for details.</p>
    <div className="dl-ability-scroll" tabIndex={0} role="region" aria-label="Ability upgrade grid, scroll horizontally on small screens">
      <table className="dl-ability-table" aria-label="Ability upgrade order">
        <thead><tr><th scope="col">Ability</th>{columns.map(i => <th scope="col" key={i} className={i === order.length ? 'dl-next-column' : ''}>{i + 1}</th>)}</tr></thead>
        <tbody>{hero.abilities.map((ability, slot) => {
          const count = order.filter(s => s === slot).length
          const canUnlock = slot !== 3 || [0, 1, 2].every(s => order.includes(s))
          return <tr key={ability.key}>
            <th scope="row"><button className="dl-grid-ability" aria-label={`Details for ${ability.name}`} onClick={() => onInspect(slot)}><GameIcon kind="abilities" id={ability.key} name={ability.name} fallback={`${slot + 1}`} eager /><span><b>{ability.name}</b><small>{slot + 1} <span aria-hidden="true">·</span> {skills.unlocked[slot] ? `Tier ${skills.ranks[slot]}` : 'Locked'}</small></span></button></th>
            {columns.map(i => {
              const active = order[i] === slot
              const rank = order.slice(0, i + 1).filter(s => s === slot).length - 1
              const target = active ? fullSkills.events[i] : null
              const reached = active && i < skills.events.length
              const next = i === order.length && count < 4 && (count > 0 || canUnlock)
              const action = active ? rank === 0 ? 'unlock' : `tier ${rank}` : count === 0 ? 'unlock' : `tier ${count}`
              return <td key={i} className={i === order.length ? 'dl-next-column' : ''}>
                {active ? <button className={`dl-upgrade-marker ${rank === 0 ? 'dl-unlock-marker' : ''} ${reached ? 'dl-upgrade-reached' : 'dl-upgrade-planned'}`} onClick={() => onUndo(i)} title={`${ability.name} ${action} · ${target?.souls.toLocaleString()} souls · Level ${target?.level}\nUndo this point and everything after it`} aria-label={`Undo from ${ability.name} ${action}, point ${i + 1}, ${reached ? 'reached' : 'planned'}`}>
                  <b>{rank === 0 ? '◇' : costs[rank - 1]}</b><small>{rank === 0 ? 'Unlock' : 'AP'}</small>
                </button> : next ? <button className="dl-grid-add" aria-label={`Plan ${ability.name} ${action}`} title={count === 0 ? `Unlock ${ability.name} · uses an unlock point` : `Queue ${ability.name} tier ${count} · ${costs[count - 1]} AP`} onClick={() => onAdd(slot)}>+</button> : <span className="dl-grid-dot" title={!canUnlock && !count ? 'Unlock the other three abilities before the ultimate' : undefined} aria-hidden="true">·</span>}
              </td>
            })}
          </tr>
        })}</tbody>
        <tfoot><tr><th scope="row">Souls<small>Level</small></th>{columns.map(i => {
          const target = fullSkills.events[i]
          return <td key={i} className={target && i < skills.events.length ? 'dl-soul-reached' : ''}>{target ? <><b title={`${target.souls.toLocaleString()} souls`}>{compact(target.souls)}</b><small>L{target.level}</small></> : <span>—</span>}</td>
        })}</tr></tfoot>
      </table>
    </div>
    <div className="dl-grid-legend"><span><i className="dl-legend-reached" />Reached</span><span><i className="dl-legend-planned" />Planned</span><span>◇ Unlock · Numbers = AP cost</span><span className={skills.unlockRemaining > 0 ? 'dl-unlock-available' : ''}>{skills.unlockRemaining} unlock point{skills.unlockRemaining === 1 ? '' : 's'} left</span>{nextEvent && <span className="dl-queue-status">Next: {hero.abilities[nextEvent.slot].name} {nextEvent.kind === 'upgrade' ? `T${nextEvent.tier} · ${Math.max(0, costs[nextEvent.tier - 1] - skills.remaining)} more AP` : 'unlock'}</span>}</div>
  </section>
}
