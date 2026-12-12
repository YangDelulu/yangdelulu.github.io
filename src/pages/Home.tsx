import { useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import './Home.css'

const destinations = [
  { id: 'stories', title: 'The story so far', note: 'The worlds that stay with us', kind: 'Stories', to: '/stories' },
  { id: 'about', title: 'About me', note: 'The person behind the projects', kind: 'Yang Lu', to: '/about' },
  { id: 'dota', title: 'Dota 2 DPS', note: 'Build heroes. Compare item efficiency.', kind: 'Game tool', to: '/tools/dota' },
  { id: 'deadlock', title: 'Deadlock', note: 'Line up items, levels, and power spikes.', kind: 'Build planner', to: '/tools/deadlock' },
  { id: 'poe2', title: 'Path of Exile 2', note: 'Trace the route to permanent rewards.', kind: 'Campaign guide', to: '/tools/poe2' },
  { id: 'backgrounds', title: 'Backgrounds', note: 'Remove or whiten an image background', kind: 'Image tool', to: '/tools/bg-remover' },
  { id: 'pdf', title: 'Images to PDF', note: 'Bring your images together', kind: 'Convert', to: '/tools/images-to-pdf' },
  { id: 'colors', title: 'Color picker', note: 'Find the shade you’re after', kind: 'Image tool', to: '/tools/color-picker' },
  { id: 'units', title: 'Unit converter', note: 'A different way to measure', kind: 'Convert', to: '/tools/unit-converter' },
  { id: 'qr', title: 'QR codes', note: 'A little shortcut to anywhere', kind: 'Create', to: '/tools/qr-generator' },
  { id: 'clock', title: 'World clock', note: 'Somewhere, it’s tomorrow', kind: 'Time', to: '/tools/world-clock' },
  { id: 'editor', title: 'Image editor', note: 'Crop, resize, and convert', kind: 'Image tool', to: '/tools/image-editor' },
]

export default function Home() {
  const [gathered, setGathered] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)
  const field = useRef<HTMLElement>(null)

  return <main className="home">
    <header className="home-masthead">
      <Link className="home-signature" to="/about">Yang Lu <span>/ Personal space</span></Link>
      <a href="mailto:YangLu.dev@gmail.com">Say hello <span aria-hidden="true">↗</span></a>
    </header>

    <div className="home-intro">
      <h1>A few things<br /><span>in my orbit.</span></h1>
      <p>Small tools I build for myself.<br />Long stories from worlds I love.<br /><span>Pick something that pulls you in.</span></p>
    </div>

    <nav ref={field} className={`gravity-field${hasInteracted ? '' : ' gravity-field--arriving'}${gathered ? ' gravity-field--gathered' : ''}`} aria-label="Explore the site"
      onPointerMove={(event) => {
        if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const rect = event.currentTarget.getBoundingClientRect()
        event.currentTarget.style.setProperty('--gravity-x', `${(event.clientX - rect.left - rect.width / 2) * 0.015}px`)
        event.currentTarget.style.setProperty('--gravity-y', `${(event.clientY - rect.top - rect.height / 2) * 0.015}px`)
      }}
      onPointerLeave={() => { field.current?.style.setProperty('--gravity-x', '0px'); field.current?.style.setProperty('--gravity-y', '0px') }}>
      <div className="gravity-decoration" aria-hidden="true"><div className="gravity-orbits"><span /><span /><span /></div></div>
      <div className="gravity-center">
        <div className="gravity-halo" aria-hidden="true" />
        <div className="gravity-disk" aria-hidden="true" />
        <button className="gravity-core" aria-expanded={!gathered} aria-controls="orbit-destinations"
          aria-label={gathered ? 'Expand navigation cards' : 'Gather navigation cards'} onClick={() => { setHasInteracted(true); setGathered(value => !value) }}>
          <span aria-hidden="true">Y / L</span><span>{gathered ? 'Explore' : 'Gather'}</span>
        </button>
        <span className="gravity-caption" aria-hidden="true">A small centre of gravity</span>
      </div>

      <div className="orbit-destinations" id="orbit-destinations" inert={gathered} aria-hidden={gathered}>
        {destinations.map((destination, index) => <div key={destination.id} className={`orbit-slot orbit-slot--${destination.id}`} style={{ '--arrival': `${index * 45}ms` } as CSSProperties}>
          <Link className={`orbit-card orbit-card--${destination.id}`} to={destination.to}>
            <span className="orbit-card-kind">{destination.kind}<span aria-hidden="true">↗</span></span>
            <h2>{destination.title}</h2>
            <p>{destination.note}</p>
          </Link>
        </div>)}
      </div>
    </nav>

    <footer className="home-footer"><span>Built for my own use. Open to yours.</span><a href="mailto:YangLu.dev@gmail.com">Bugs, ideas, or a hello <span aria-hidden="true">↗</span></a></footer>
  </main>
}
