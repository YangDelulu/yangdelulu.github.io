import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import type { StoryBranch, StoryCharacter, StoryCollection, StoryImage, StorySource } from '../../content/types'
import StoryProse from './StoryProse'
import StoryGallery from './StoryGallery'
import './stories.css'

const kindLabels: Record<StoryBranch['kind'], string> = {
  raid: 'Raid', dungeon: 'Dungeon', strike: 'Strike',
  'side-story': 'Side story', lore: 'Lore', season: 'Season',
}

function Sources({ sources }: { sources: StorySource[] }) {
  if (!sources.length) return null
  return (
    <details className="story-sources">
      <summary>Sources & further reading <span>{sources.length}</span></summary>
      <ul>{sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a></li>)}</ul>
      <p>Source pages may discuss revelations from later in the story.</p>
    </details>
  )
}

function StoryFigure({ image }: { image: StoryImage }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
    <figure className="story-figure">
      <img src={image.displaySrc ?? image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      <figcaption>{image.caption} <span>{image.sourceUrl ? <a href={image.sourceUrl} target="_blank" rel="noreferrer">{image.credit}</a> : image.credit}</span></figcaption>
    </figure>
  )
}

function StoryImages({ images }: { images?: StoryImage[] }) {
  return images?.map((image) => <StoryFigure image={image} key={image.src} />)
}

function BranchDialog({ branch, chapterTitle, chapterId, chapterIds, characters, mainStory, onClose }: {
  branch: StoryBranch
  chapterTitle: string
  chapterId: string
  chapterIds: string[]
  characters?: StoryCharacter[]
  mainStory: boolean
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    const previousFocus = document.activeElement
    const scrollY = window.scrollY
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    element.showModal()
    closeButton.current?.focus({ preventScroll: true })
    return () => {
      element.close()
      document.body.style.overflow = oldOverflow
      window.scrollTo({ top: scrollY, behavior: 'instant' })
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    if (dialog.current) dialog.current.scrollTop = 0
    closeButton.current?.focus({ preventScroll: true })
  }, [branch.id])

  return (
    <dialog ref={dialog} className="story-dialog" aria-labelledby="story-branch-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="story-dialog-body">
        <header className="story-dialog-toolbar">
          <span>{kindLabels[branch.kind]} · {chapterTitle}</span>
          <button ref={closeButton} onClick={onClose} aria-label="Close details">✕</button>
        </header>
        <div className="story-dialog-content">
          <p className="story-eyebrow">{mainStory ? 'A closer look' : 'Off the main path'}</p>
          <h2 id="story-branch-title">{branch.title}</h2>
          <p className="story-dialog-intro">{branch.teaser}</p>
          {!!branch.images?.length && <StoryGallery key={branch.id} images={branch.images} title={branch.title} />}
          {branch.collection && <div className="story-lore-context">
            <span className="story-eyebrow">From the lore collection</span>
            <h3>{branch.collection}</h3>
            {branch.acquisition && <p><strong>Originally found:</strong> {branch.acquisition}</p>}
            {branch.relatedActivity && <p><strong>Alongside:</strong> {branch.relatedActivity}</p>}
          </div>}
          <StoryProse paragraphs={branch.paragraphs} characters={characters} chapterId={chapterId} chapterIds={chapterIds} />
          {branch.originalText && <a className="story-original-link" href={branch.originalText.url} target="_blank" rel="noreferrer">Read the original lore <span aria-hidden="true">↗</span><span>{branch.originalText.label}</span></a>}
          <Sources sources={branch.sources} />
          <button className="story-return" onClick={onClose}>← Back to the main story<span>Your place is saved</span></button>
        </div>
      </div>
    </dialog>
  )
}

function readBookmark(id: string): string | null {
  try { return localStorage.getItem(`story:${id}:chapter`) } catch { return null }
}

export default function StoryReader({ story }: { story: StoryCollection }) {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const chapterParam = params.get('chapter')
  const sideParam = params.get('side')
  const [activeChapter, setActiveChapter] = useState(story.chapters[0]?.id ?? '')
  const [bookmark] = useState(() => readBookmark(story.id))
  const [progress, setProgress] = useState(0)
  const [contentsOpen, setContentsOpen] = useState(false)
  const article = useRef<HTMLElement>(null)
  const previousChapterParam = useRef<string | null>(null)
  const initialChapter = useRef(chapterParam)
  const chapters = story.chapters
  const chapterIds = useMemo(() => chapters.map((chapter) => chapter.id), [chapters])
  const branches = useMemo(() => chapters.flatMap((chapter) => chapter.branches.map((branch) => ({ branch, chapter }))), [chapters])
  const selected = branches.find(({ branch }) => branch.id === sideParam)
  const savedChapter = chapters.find((chapter) => chapter.id === bookmark)
  const words = useMemo(() => chapters.reduce((count, chapter) => count + chapter.paragraphs.join(' ').split(/\s+/).length, 0), [chapters])
  const jumpTo = useCallback((id: string) => {
    const element = document.getElementById(`chapter-${id}`)
    element?.scrollIntoView({ behavior: 'instant', block: 'start' })
    element?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!initialChapter.current) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  useEffect(() => {
    if (!contentsOpen) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setContentsOpen(false) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [contentsOpen])

  useEffect(() => {
    if (chapterParam && previousChapterParam.current !== chapterParam) jumpTo(chapterParam)
    previousChapterParam.current = chapterParam
  }, [chapterParam, jumpTo])

  useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (!article.current) return
        const rect = article.current.getBoundingClientRect()
        const distance = Math.max(1, rect.height - window.innerHeight)
        setProgress(Math.round(Math.max(0, Math.min(100, -rect.top / distance * 100))))
        const current = [...article.current.querySelectorAll<HTMLElement>('[data-story-chapter]')]
          .reverse().find((element) => element.getBoundingClientRect().top <= 160)
        if (current) {
          const id = current.dataset.storyChapter ?? ''
          setActiveChapter(id)
          try { localStorage.setItem(`story:${story.id}:chapter`, id) } catch { /* Reading works without storage. */ }
        }
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [story.id])

  const goToChapter = (id: string) => {
    const next = new URLSearchParams(params)
    next.set('chapter', id)
    next.delete('side')
    setParams(next)
    setContentsOpen(false)
    jumpTo(id)
  }

  const openBranch = (id: string) => {
    const next = new URLSearchParams(params)
    next.set('side', id)
    setParams(next, { state: { storyBranch: true } })
  }

  const closeBranch = () => {
    const state: unknown = location.state
    if (state && typeof state === 'object' && 'storyBranch' in state && state.storyBranch === true) {
      void navigate(-1)
    } else {
      const next = new URLSearchParams(params)
      next.delete('side')
      setParams(next, { replace: true })
    }
  }

  return (
    <div className="story-reader">
      <a className="story-skip" href="#story-reading-start" onClick={(event) => { event.preventDefault(); goToChapter(chapters[0].id) }}>Skip to the story</a>
      <header className="story-topbar">
        <Link to="/stories" className="story-topbar-back">← The story so far</Link>
        <span className="story-topbar-title">{story.subtitle}</span>
        <button className="story-contents-toggle" aria-expanded={contentsOpen} aria-controls="story-contents" onClick={() => setContentsOpen(!contentsOpen)}>Chapters ☰</button>
        <div className="story-progress" role="progressbar" aria-label="Reading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><span style={{ width: `${progress}%` }} /></div>
      </header>

      <section className="story-hero">
        <img className="story-hero-art" src={story.cover} alt="" width="1200" height="720" fetchPriority="high" />
        <div className="story-hero-copy">
          <p className="story-eyebrow">{story.subtitle} <span>{story.period}</span></p>
          <h1>{story.title}</h1>
          <p className="story-deck">{story.description}</p>
          <div className="story-hero-meta"><span>{chapters.length} chapters</span><span>~{Math.ceil(words / 220)} min on the main path</span></div>
          <button className="story-start" onClick={() => goToChapter(chapters[0].id)}>{story.startLabel} <span aria-hidden="true">↓</span></button>
          {savedChapter && <button className="story-resume" onClick={() => goToChapter(savedChapter.id)}>Continue at {savedChapter.title} →</button>}
        </div>
        <span className="story-hero-caption">{story.sagaLabel}</span>
      </section>

      <div className="story-layout">
        <aside className={`story-sidebar ${contentsOpen ? 'story-sidebar--open' : ''}`} id="story-contents">
          <nav aria-label="Story chapters">
            <p className="story-eyebrow">The main path</p>
            {chapters.map((chapter, index) => (
              <div key={chapter.id}>
                {(index === 0 || chapter.game !== chapters[index - 1].game) && <p className="story-nav-game">{chapter.game}</p>}
                <button className={activeChapter === chapter.id ? 'is-current' : ''} aria-current={activeChapter === chapter.id ? 'location' : undefined} onClick={() => goToChapter(chapter.id)}>
                  <span>{String(index + 1).padStart(2, '0')}</span>{chapter.title}
                </button>
              </div>
            ))}
          </nav>
        </aside>

        <main className="story-main">
          <div className="story-reading-note">
            <span className="story-eyebrow">Before you begin</span>
            <p>Full spoilers through <strong>{story.spoilerThrough}</strong>. {story.orderNote}</p>
            <p>Follow the story straight down. Underlined passages open a closer look at the events they describe. Highlighted character names reveal portraits on hover or tap. Optional stories and lore sit beside their chapters; close any panel to return to your place.</p>
          </div>

          <article ref={article} aria-label={`${story.subtitle} story`}>
            {chapters.map((chapter, index) => {
              const sideBranches = chapter.branches.filter((branch) => !chapter.references?.some((reference) => reference.branchId === branch.id))
              return (
                <section className="story-chapter" key={chapter.id} id={`chapter-${chapter.id}`} data-story-chapter={chapter.id} aria-labelledby={`title-${chapter.id}`} tabIndex={-1}>
                  <div className="story-chapter-top"><span>{String(index + 1).padStart(2, '0')}</span><p>{chapter.game} <span> / </span> {chapter.release}</p></div>
                  <p className="story-eyebrow">{chapter.kicker}</p>
                  <h2 id={`title-${chapter.id}`}>{chapter.title}</h2>
                  <StoryProse paragraphs={chapter.paragraphs} references={chapter.references} characters={story.characters} chapterId={chapter.id} chapterIds={chapterIds} onOpen={openBranch} />
                  <StoryImages images={chapter.images} />
                  {chapter.quotes?.map((quote) => (
                    <figure className="story-quote-card" key={quote.text}>
                      <span className="story-quote-mark" aria-hidden="true">“</span>
                      <blockquote cite={quote.source.url}><p>{quote.text}</p></blockquote>
                      <figcaption><span>{quote.speaker}</span><span>{quote.context}</span><a href={quote.source.url} target="_blank" rel="noreferrer">Dialogue source ↗</a></figcaption>
                    </figure>
                  ))}
                  {sideBranches.length > 0 && <div className="story-branches">
                    <p className="story-branch-heading"><span aria-hidden="true">↳</span> Off the main path <span>{sideBranches.length} stories</span></p>
                    <div className="story-branch-grid">{sideBranches.map((branch) => (
                      <button key={branch.id} className="story-branch-card" onClick={() => openBranch(branch.id)} aria-haspopup="dialog">
                        <span className={`story-kind story-kind--${branch.kind}`}>{kindLabels[branch.kind]}</span>
                        <strong>{branch.title} <span aria-hidden="true">↗</span></strong>
                        <span className="story-branch-teaser">{branch.teaser}</span>
                      </button>
                    ))}</div>
                  </div>}
                  <Sources sources={chapter.sources} />
                </section>
              )
            })}
          </article>

          <section className="story-ending">
            <p className="story-eyebrow">End of this telling</p>
            <h2>There's always another story.</h2>
            <p>{story.endingNote}</p>
            <Link to="/stories">← Back to the collection</Link>
          </section>

          <footer className="story-colophon">
            <p>Original summary, with sources linked throughout. Story and characters belong to their respective creators. {story.coverCredit}</p>
            <p>Coverage: {story.coverage}. Updated {story.updated}.</p>
          </footer>
        </main>
      </div>
      {sideParam && !selected && <div className="story-invalid-link" role="alert">That story isn't in this collection. <button onClick={closeBranch}>Dismiss</button></div>}
      {selected && <BranchDialog branch={selected.branch} chapterTitle={selected.chapter.title}
        chapterId={selected.chapter.id} chapterIds={chapterIds} characters={story.characters}
        mainStory={selected.chapter.references?.some((reference) => reference.branchId === selected.branch.id) ?? false}
        onClose={closeBranch} />}
    </div>
  )
}
