import { useEffect, useRef } from 'react'
import GameIcon from './GameIcon'
import { abilityValues } from './model'
import type { Ability, Skills } from './model'

const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })

export default function AbilityDetails({ ability, slot, rank, count, costs, targets, stats, unlocked, plannedUnlocked, canUnlock, onQueue, onClose }: {
  ability: Ability; slot: number; rank: number; count: number; costs: number[]
  unlocked: boolean; plannedUnlocked: boolean; canUnlock: boolean; targets: Skills['events']; stats: Record<string, number>; onQueue: () => void; onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => { element?.close() }
  }, [])
  return <dialog ref={dialog} className="dl-dialog dl-ability-dialog" aria-label={`${ability.name} ability details`} onCancel={event => { event.preventDefault(); dialog.current?.close() }} onClose={onClose}>
    <div className="dl-section-heading"><div className="dl-dialog-title"><GameIcon kind="abilities" id={ability.key} name={ability.name} eager /><div><p className="dl-eyebrow">Ability {slot + 1} · {unlocked ? `Tier ${rank} at checkpoint` : 'Locked at checkpoint'}</p><h2>{ability.name}</h2></div></div><button autoFocus aria-label="Close ability details" onClick={() => dialog.current?.close()}>×</button></div>
    <div className="dl-detail-unlock"><strong>Ability unlock</strong><span>{unlocked ? '✓ Reached' : plannedUnlocked ? 'Planned' : 'Not queued'} · Uses an unlock point, 0 AP</span>{targets.find(a => a.kind === 'unlock') && <small>{fmt(targets.find(a => a.kind === 'unlock')!.souls)} souls · Level {targets.find(a => a.kind === 'unlock')!.level}</small>}</div>
    <h3>Upgrade bonuses</h3>
    <div className="dl-ability-upgrades">{[1, 2, 3].map(tier => {
      const target = targets.find(a => a.tier === tier)
      const effects = ability.upgrades[tier - 1]
      return <div className={rank >= tier ? 'dl-detail-reached' : ''} key={tier}>
        <div><b>Tier {tier}</b><span>{costs[tier - 1]} AP</span><small>{rank >= tier ? '✓ Reached' : count >= tier ? 'Planned' : 'Not queued'}</small></div>
        <div>{effects.map(u => <p key={[u.property, u.type, u.stat].join('/')}>{u.value !== null && u.value >= 0 ? '+' : ''}{u.raw}{u.type === 'EAddToScale' ? '' : ability.properties[u.property]?.unit}{' '}{u.label}{u.property === 'HealAmpRegenPenaltyPercent' ? ' (regen)' : ''}{u.type === 'EAddToScale' ? ' scaling' : ''}</p>)}
          {target && <small>{fmt(target.souls)} souls · Level {target.level}</small>}
        </div>
      </div>
    })}</div>
    <details><summary>Values at this checkpoint · Tier {rank}</summary><p className="dl-footnote">Includes supported linear scaling and tier bonuses, before target defenses and healing amplification. Conditional effects are not simulated.</p>{abilityValues(ability, rank, stats).filter(p => p.value !== 0 || p.base !== 0 || p.coefficient !== 0).map(p => <p className="dl-detail-stat" key={p.key}><span>{p.label}</span><strong>{p.supported ? fmt(p.computed!) : `${p.raw} · base only`}{p.supported && p.unit}<small>{p.coefficient !== 0 && `${p.coefficient} × ${p.stat === 'ETechPower' ? 'spirit' : p.stat ?? 'stat'}`}{!p.supported && ' · scaling excluded'}</small></strong></p>)}</details>
    <button disabled={count === 3 || (!plannedUnlocked && !canUnlock)} onClick={onQueue}>{!plannedUnlocked ? canUnlock ? 'Queue ability unlock' : 'Unlock the other three abilities first' : count < 3 ? `Queue tier ${count + 1} · ${costs[count]} AP` : 'All tiers queued'}</button>
  </dialog>
}
