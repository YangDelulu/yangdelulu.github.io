import type { Decision } from './poeCampaign'

type Checks = { done: string[], encounters: string[], choices: Record<string, string> }

// A helped bandit is the recipient. Only the other bandits drop amulets.
export function banditState(decision: Decision, index: number, progress: Checks) {
  const complete = progress.done.includes(index + decision.at)
  const selected = decision.options.find(o => o.key === progress.choices[decision.id])
  const kills = selected ? Object.keys(decision.locations).filter(id => id !== selected.key) : []
  const pending = kills.filter(id => !progress.encounters.includes(index + id))
  const ready = !!selected && !pending.length && !complete
  const count = kills.length - pending.length
  const missing = pending.map(id => decision.locations[id].name)
  const message = complete
    ? 'Apex received' + (selected ? ' from ' + selected.recipient : '') + '. Use it at the Dark Altar in the Ancient Pyramid.'
    : ready
      ? selected.handIn + ' Check “Apex received” after the hand-in.'
      : selected ? 'Kill ' + missing.join(' and ') + '. ' + selected.handIn : decision.prompt
  return { complete, selected, ready, pending, count, required: kills.length, message }
}
