import type { Hero, Item } from './model'
import { itemMaintenanceWarning, type Maintenance } from './maintenance'
import { heroEffectSignature } from './heroCoverage'
import { effectSignature } from './itemCoverage'
import { reviewedFingerprint, type CoverageHistory } from './reviewedFingerprint'
import heroCoverage from './heroCoverage.json' with { type: 'json' }
import itemCoverage from './coverage.json' with { type: 'json' }

export interface CalculationData {
  patch: string
  fetchedAt?: string
  heroes: Hero[]
  items: Item[]
  maintenance?: Maintenance
  compatibility?: {
    heroPatches: Record<string, string | null>
    heroVersions: Record<string, string | null>
    versions: Record<string, CalculationData>
  }
}

export interface CalculationContext {
  patch: string
  items: Item[]
  maintenance: Maintenance
}

const reviewedHeroes: Record<string, string> = heroCoverage.heroes
const reviewedItems: Record<string, string> = itemCoverage.items
const itemHistory: CoverageHistory & typeof itemCoverage = itemCoverage
const heroHistory: CoverageHistory & typeof heroCoverage = heroCoverage

function blockers(data: CalculationData, key: string): string[] {
  return (data.maintenance?.issues ?? []).filter(issue => issue.status === 'needs-review'
    && (issue.scope === 'global' || issue.scope === 'item' || issue.key === key)).map(issue => issue.reason ?? issue.scope)
}

function modelMatches(data: CalculationData, hero: Hero): boolean {
  return reviewedFingerprint(reviewedHeroes, heroHistory.patches, hero.key, data.patch) === heroEffectSignature(hero)
    && data.items.every(item => itemMaintenanceWarning(item.key, data.maintenance ?? { issues: [] })
      || reviewedFingerprint(reviewedItems, itemHistory.patches, item.key, data.patch) === effectSignature(item))
}

/** Resolve a whole compatible dataset; never mix archived skills with current shop values. */
export function resolveHeroData(data: CalculationData, key: string) {
  const reference = data.compatibility?.heroVersions[key]
  const archived = reference ? data.compatibility?.versions[reference] : undefined
  const currentHero = data.heroes.find(hero => hero.key === key)
  const oldHero = archived?.heroes.find(hero => hero.key === key)
  const reasons = blockers(data, key)
  const waiting = Boolean(data.compatibility && key in data.compatibility.heroVersions)
  const currentCompatible = currentHero && modelMatches(data, currentHero)
  const outdated = waiting || reasons.length > 0 || !currentCompatible
  const legacy = outdated && archived && oldHero && !blockers(archived, key).length && modelMatches(archived, oldHero)
  const selected = legacy ? archived : data
  const hero = legacy ? oldHero : currentHero ?? oldHero
  if (!hero) return undefined
  const context: CalculationContext = { patch: selected.patch, items: selected.items, maintenance: selected.maintenance ?? { issues: [] } }
  // A missing/unusable archive must stay visibly unranked even if its flags were acknowledged.
  if (outdated && !legacy && !reasons.length) context.maintenance = { issues: [...context.maintenance.issues, {
    id: `compatibility:${key}`, scope: 'hero', key, status: 'needs-review', reason: 'Current patch support has not been validated and promoted.',
  }] }
  return { hero, items: selected.items, context, outdated, legacy: Boolean(legacy),
    patch: selected.patch, supportedPatch: legacy ? archived.patch : data.compatibility?.heroPatches[key] ?? (currentCompatible ? data.patch : reviewedHeroes[key] ? heroCoverage.patch : null),
    reasons: [...new Set(reasons)], latestPatch: data.patch }
}

export function archivedPatch(data: CalculationData, patch: string) {
  return Object.values(data.compatibility?.versions ?? {}).find(version => version.patch === patch)
}

export function availableHeroes(data: CalculationData): Hero[] {
  const heroes = new Map(data.heroes.map(hero => [hero.key, hero]))
  for (const [key, reference] of Object.entries(data.compatibility?.heroVersions ?? {})) {
    const old = reference && data.compatibility?.versions[reference]?.heroes.find(hero => hero.key === key)
    if (old && !heroes.has(key)) heroes.set(key, old)
  }
  return [...heroes.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/** Preserve player selections, rebinding their values to the selected calculation patch. */
export function rebaseInventory(items: Item[], catalog: Item[]): Item[] {
  return items.flatMap(item => {
    const record = catalog.find(candidate => candidate.key === item.key)
    return record ? [{ ...record, state: item.state }] : []
  })
}
