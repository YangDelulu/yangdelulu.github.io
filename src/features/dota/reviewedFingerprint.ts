type Fingerprints = Readonly<Record<string, string>>
type ByPatch = Readonly<Record<string, Fingerprints>>

export type CoverageHistory = { patches?: ByPatch }

/** An exact patch can refine a series. The original review remains valid for legacy datasets. */
export function reviewedFingerprint(baseline: Fingerprints, patches: ByPatch | undefined, key: string, patch?: string): string | undefined {
  if (!patch || !patches) return baseline[key]
  const series = /^(\d+\.\d+)[a-z]*$/.exec(patch)?.[1]
  return patches[patch]?.[key]
    ?? (series ? patches[series]?.[key] : undefined)
    ?? baseline[key]
}
