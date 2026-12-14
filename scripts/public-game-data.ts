import type { Plugin } from 'vite'

type Snapshot = {
  review?: unknown
  maintenance?: { issues: { status: string; scope: string; key?: string }[] }
  compatibility?: { manualReviews?: unknown; versions: Record<string, Snapshot> }
}

function removeReviewNotes(data: Snapshot) {
  delete data.review
  if (data.maintenance) {
    // Keep the minimum needed to withhold unsafe rankings, including archived calculations.
    data.maintenance.issues = data.maintenance.issues
      .filter(issue => issue.status === 'limited' || issue.status === 'needs-review')
      .map(({ scope, key, status }) => ({ scope, key, status }))
  }
  if (data.compatibility) {
    delete data.compatibility.manualReviews
    Object.values(data.compatibility.versions).forEach(removeReviewNotes)
  }
}

export function publicGameData(): Plugin {
  return {
    name: 'public-game-data',
    enforce: 'pre',
    transform(source, id) {
      if (!/\/src\/data\/(dota|deadlock)\.json$/.test(id)) return
      const data = JSON.parse(source) as Snapshot
      removeReviewNotes(data)
      return JSON.stringify(data)
    },
  }
}
