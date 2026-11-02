import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { StoryCharacter, StoryPortrait } from '../../content/types'

function PortraitGallery({ images }: { images: StoryPortrait[] }) {
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState<string[]>([])
  const available = images.filter((image) => !failed.includes(image.src))
  const image = available[index % available.length]
  if (!image) return <span className="story-portrait-unavailable">Portrait unavailable.</span>
  const crop = image.crop
  return <>
    <span className="story-portrait-viewport" style={crop ? { aspectRatio: `${crop.width} / ${crop.height}` } : undefined}>
      <img className={`story-portrait-image${crop ? ' story-portrait-image--cropped' : ''}`} src={image.displaySrc ?? image.src} alt={image.alt} width={image.width} height={image.height}
        style={crop ? { width: `${image.width / crop.width * 100}%`, height: `${image.height / crop.height * 100}%`, left: `${-crop.x / crop.width * 100}%`, top: `${-crop.y / crop.height * 100}%` } : undefined}
        referrerPolicy="no-referrer" decoding="async" onError={() => setFailed((previous) => [...previous, image.src])} />
    </span>
    {available.length > 1 && <span className="story-portrait-controls" aria-label="Portrait images">
      <button onClick={() => setIndex((index + available.length - 1) % available.length)} aria-label="Previous portrait">←</button>
      <span aria-live="polite">{index % available.length + 1} / {available.length}</span>
      <button onClick={() => setIndex((index + 1) % available.length)} aria-label="Next portrait">→</button>
    </span>}
    <span className="story-portrait-caption">{image.caption}</span>
    <a className="story-portrait-credit" href={image.src} target="_blank" rel="noreferrer">{image.credit} · View original ↗</a>
  </>
}

export default function CharacterMention({ character, images, children }: {
  character: StoryCharacter
  images: StoryPortrait[]
  children: string
}) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const card = useRef<HTMLSpanElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pinned = useRef(false)
  const openingPosition = useRef<{ top: number; left: number; width: number; height: number } | undefined>(undefined)
  const [open, setOpen] = useState(false)

  const clearTimer = useCallback(() => { clearTimeout(timer.current) }, [])
  const hide = useCallback((restoreFocus = false) => {
    clearTimer()
    card.current?.hidePopover()
    pinned.current = false
    if (restoreFocus) trigger.current?.focus({ preventScroll: true })
  }, [clearTimer])
  const position = useCallback(() => {
    if (!trigger.current || !card.current) return
    const anchor = trigger.current.getBoundingClientRect()
    const width = Math.min(320, window.innerWidth - 24)
    const height = card.current.getBoundingClientRect().height
    const top = anchor.bottom + 8 + height <= window.innerHeight - 12 ? anchor.bottom + 8 : Math.max(12, anchor.top - height - 8)
    card.current.style.left = `${Math.max(12, Math.min(anchor.left, window.innerWidth - width - 12))}px`
    card.current.style.top = `${top}px`
  }, [])
  const show = () => {
    clearTimer()
    card.current?.showPopover()
    setOpen(true)
    position()
    const anchor = trigger.current?.getBoundingClientRect()
    if (anchor) openingPosition.current = { top: anchor.top, left: anchor.left, width: window.innerWidth, height: window.innerHeight }
  }
  const delayHide = () => {
    clearTimer()
    timer.current = setTimeout(() => {
      if (!pinned.current && !card.current?.contains(document.activeElement)) hide()
    }, 220)
  }

  useEffect(() => {
    const element = card.current
    if (!element) return
    const toggle = () => {
      const visible = element.matches(':popover-open')
      setOpen(visible)
      if (!visible) pinned.current = false
    }
    element.addEventListener('toggle', toggle)
    return () => { clearTimeout(timer.current); element.removeEventListener('toggle', toggle) }
  }, [])

  useEffect(() => {
    if (!open || !card.current) return
    const observer = new ResizeObserver(position)
    observer.observe(card.current)
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && card.current?.contains(event.target)) return
      const anchor = trigger.current?.getBoundingClientRect()
      const opening = openingPosition.current
      // Scrolling a name into view may dispatch its final scroll event after click.
      if (anchor && opening && Math.abs(anchor.top - opening.top) < 1 && Math.abs(anchor.left - opening.left) < 1 &&
        window.innerWidth === opening.width && window.innerHeight === opening.height) return
      hide()
    }
    window.addEventListener('resize', dismiss)
    window.addEventListener('scroll', dismiss, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', dismiss)
      window.removeEventListener('scroll', dismiss, true)
    }
  }, [open, hide, position])

  return <span className="story-character-mention">
    <button ref={trigger} className="story-character-name" data-character-id={character.id} aria-haspopup="dialog" aria-expanded={open} aria-controls={id}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' && window.matchMedia('(hover: hover)').matches) {
          clearTimer(); timer.current = setTimeout(show, 180)
        }
      }}
      onPointerLeave={delayHide}
      onClick={() => {
        if (pinned.current && card.current?.matches(':popover-open')) { hide(true); return }
        show(); pinned.current = true; closeButton.current?.focus({ preventScroll: true })
      }}>
      {children}
    </button>
    <span ref={card} id={id} popover="auto" role="dialog" aria-label={`${character.name} portraits`} className="story-portrait-card"
      onPointerEnter={clearTimer} onPointerLeave={delayHide}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); hide(true) } }}>
      <span className="story-portrait-heading"><strong>{character.name}</strong><button ref={closeButton} onClick={() => hide(true)} aria-label="Close portrait">✕</button></span>
      {open && <PortraitGallery images={images} />}
    </span>
  </span>
}
