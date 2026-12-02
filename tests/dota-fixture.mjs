import active from '../src/data/dota.json' with { type: 'json' }
import { defaults } from '../src/features/dota/model.ts'

// Existing numerical and UI regression expectations are tied to this reviewed patch.
export const legacySnapshot = active.patch === '7.41f'
  ? active
  : Object.values(active.compatibility.versions).find(version => version.patch === '7.41f')

export const legacyDefaults = {
  ...defaults,
  calculationContext: {
    patch: legacySnapshot.patch,
    items: legacySnapshot.items,
    get maintenance() { return legacySnapshot.maintenance ?? { issues: [] } },
  },
}
