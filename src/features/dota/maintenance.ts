import snapshot from '../../data/dota.json' with { type: 'json' }
import type { Hero, Item, Settings } from './model'

export interface MaintenanceIssue {
  id?: string
  scope: 'global' | 'hero' | 'item'
  key?: string
  status: 'needs-review' | 'accepted' | 'limited' | 'deferred'
  reason?: string
}

export interface Maintenance { issues: MaintenanceIssue[] }

const importedMaintenance = () => (snapshot as unknown as { maintenance?: Maintenance }).maintenance

const itemLimits: Record<string, string> = {
  devastator: 'Devastator’s Magic Corruption timing is excluded.',
  gungir: 'Gleipnir’s Chain Lightning and Eternal Chains interaction is excluded.',
  hydras_breath: 'Hydra’s Breath secondary attacks are excluded.',
  starforge: 'Starforge’s Meteor Hammer and Celestial Flare sequence is excluded.',
}

function limitation(issue: MaintenanceIssue): string {
  if (issue.scope === 'item') return itemLimits[issue.key ?? ''] ?? 'This item’s effects are only partially modeled.'
  return issue.scope === 'hero' ? 'This hero’s abilities are only partially modeled.' : 'Some combat rules are only partially modeled.'
}

export function itemMaintenanceWarning(key: string, maintenance: Maintenance | undefined = importedMaintenance()): string | undefined {
  const issue = maintenance?.issues.find(issue => (issue.status === 'needs-review' || issue.status === 'limited') && issue.scope === 'item' && issue.key === key)
  return issue && limitation(issue)
}

/** Import review flags travel with the snapshot, including upgrades consumed outside inventory. */
export function maintenanceWarnings(hero: Hero, items: Item[], settings: Settings,
  maintenance: Maintenance | undefined = settings.calculationContext?.maintenance ?? importedMaintenance()): string[] {
  const relevantItems = new Set(items.map(item => item.key))
  if (settings.scepterBlessing) { relevantItems.add('ultimate_scepter'); relevantItems.add('ultimate_scepter_2') }
  if (settings.shard) relevantItems.add('aghanims_shard')
  if (settings.consumedMoon) relevantItems.add('moon_shard')
  return [...new Set((maintenance?.issues ?? []).filter(issue => (issue.status === 'needs-review' || issue.status === 'limited')
    && (issue.scope === 'global' || (issue.scope === 'hero' && issue.key === hero.key)
      || (issue.scope === 'item' && relevantItems.has(issue.key ?? ''))))
    .map(limitation))]
}
