import type { Act, Stop } from './poeCampaign'

type Category = 'Story' | 'Permanent' | 'Essential' | 'Optional'
export type Objective = Stop & {
  category: Category
  layout: 'full' | 'compact' | 'note'
  number?: number
}
export type RouteAct = Omit<Act, 'stops' | 'routeNotes'> & { stops: Objective[] }

export type Step = {
  at: string
  via: string
  category?: Category
  target?: string
  task?: string
  source?: string
}

// Use place IDs for progress. Number only the core route so hiding extras never shifts a step.
export const reward = (at: string, via: string, task?: string): Step => ({ at, via, task })
export const essential = (at: string, via: string, task?: string): Step => ({ at, via, task, category: 'Essential' })
export const optional = (at: string, via: string, task?: string): Step => ({ at, via, task, category: 'Optional' })
export const story = (at: string, via: string, target: string, task: string, source?: string): Step =>
  ({ at, via, target, task, source, category: 'Story' })

export function campaignRoute(acts: Act[], steps: Step[][]): RouteAct[] {
  return acts.map((act, i) => {
    let number = 0
    const stops = steps[i].map((step): Objective => {
      const pin = act.stops.find(s => s.at === step.at)
      const note = act.routeNotes?.find(s => s.at === step.at)
      const base = pin ?? note
      const category = step.category ?? (note ? note.msq ? 'Story' : 'Optional'
        : pin?.kind === 'Trial' || pin?.ascendancy ? 'Essential' : 'Permanent')
      const target = step.target ?? base?.target
      const task = step.task ?? base?.task
      if (!act.places[step.at] || !target || !task) throw new Error('Incomplete objective ' + act.name + ' / ' + step.at)
      return {
        ...base, target, task, category, at: step.at, via: step.via,
        prize: base?.prize ?? 'Story progress', source: step.source ?? base?.source,
        msq: base?.msq ?? (category === 'Story' ? target : undefined),
        layout: pin ? 'full' : note ? 'note' : 'compact',
        number: category === 'Optional' ? undefined : ++number,
      }
    })
    return { ...act, stops }
  })
}
