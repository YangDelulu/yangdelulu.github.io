import { useState } from 'react'
import artwork from '../../data/deadlock-art.json'

type Kind = 'heroes' | 'abilities' | 'items'
const images = artwork as { heroes: Record<string, string>; abilities: Record<string, string>; items: Record<string, string> }

/** Keep the layout and identifying label when a future patch has no matching art. */
export default function GameIcon({ kind, name, id, fallback, eager = false }: {
  kind: Kind; name: string; id: string; fallback?: string; eager?: boolean
}) {
  const [failed, setFailed] = useState('')
  const path = images[kind][id]
  return <span className={`dl-game-icon dl-icon-${kind}`} aria-hidden="true">
    {path && failed !== path
      ? <img src={`${import.meta.env.BASE_URL}${path}`} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(path)} />
      : <span className="dl-icon-fallback" title={`${name} artwork unavailable`}>{fallback ?? name.split(/\W+/).map(w => w[0]).slice(0, 2).join('')}</span>}
  </span>
}

export function CategoryIcon({ category }: { category: 'weapon' | 'vitality' | 'spirit' }) {
  return <svg className="dl-category-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    {category === 'weapon' ? <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 1v4m0 14v4M1 12h4m14 0h4" /></>
      : category === 'vitality' ? <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />
        : <><path d="m12 2 3 7 7 .5-5.5 5L18 22l-6-4-6 4 1.5-7.5L2 9.5 9 9z" /><circle cx="12" cy="12" r="3" /></>}
  </svg>
}
