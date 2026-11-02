import GameIcon from './GameIcon'
import type { AbilityEvent, Hero } from './model'

export default function AbilityMilestone({ hero, event, dropIndex, activeTarget }: {
  hero: Hero; event: AbilityEvent; dropIndex: number; activeTarget: string | null
}) {
  const ability = hero.abilities[event.slot]
  const target = `${dropIndex}:${event.souls}`
  return <div className={`dl-milestone-card dl-milestone-line ${activeTarget === target ? 'dl-drop-active' : ''}`} data-dl-drop={target}>
    <GameIcon kind="abilities" id={ability.key} name={ability.name} />
    <div className="dl-event-title"><strong>{ability.name} <b>{event.kind === 'unlock' ? 'Unlocked' : `T${event.tier}`}</b></strong></div>
    <div className="dl-event-souls"><b>{event.souls.toLocaleString()}</b><small>souls · L{event.level}</small></div>
  </div>
}
