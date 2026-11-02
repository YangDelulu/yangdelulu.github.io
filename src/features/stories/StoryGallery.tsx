import { useState } from 'react'
import type { StoryImage } from '../../content/types'

export default function StoryGallery({ images, title }: { images: StoryImage[]; title: string }) {
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState<string[]>([])
  const available = images.filter((image) => !failed.includes(image.src))
  const current = index % available.length
  const image = available[current]
  if (!image) return null

  return <section className="story-gallery" aria-label={`${title} gallery`}>
    <figure>
      <a className="story-gallery-original" href={image.src} target="_blank" rel="noreferrer" aria-label={`View full image: ${image.alt}`}>
        <img key={image.src} src={image.displaySrc ?? image.src} alt={image.alt} width={image.width} height={image.height}
          referrerPolicy="no-referrer" decoding="async"
          onError={() => setFailed((previous) => [...previous, image.src])} />
        <span aria-hidden="true">View full image ↗</span>
      </a>
      <figcaption>
        <span>{image.caption}</span>
        <span className="story-gallery-credit">{image.sourceUrl
          ? <a href={image.sourceUrl} target="_blank" rel="noreferrer">{image.credit} · Source ↗</a>
          : image.credit}</span>
      </figcaption>
    </figure>
    {available.length > 1 && <div className="story-gallery-controls" aria-label="Gallery controls">
      <button onClick={() => setIndex((current + available.length - 1) % available.length)} aria-label="Previous image">←</button>
      <span aria-live="polite" aria-atomic="true">{current + 1} / {available.length}</span>
      <button onClick={() => setIndex((current + 1) % available.length)} aria-label="Next image">→</button>
    </div>}
  </section>
}
