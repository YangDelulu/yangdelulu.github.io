import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import SiteSearch from '../components/SiteSearch'
import { destinations } from '../destinations'
import './Home.css'

export default function Home() {
  const [gathered, setGathered] = useState(false)
  const [hasInteracted, setHasInteracted] = useState(false)

  return <main className="home">
    <header className="home-masthead">
      <Link className="home-signature" to="/about"><img src="/orbit.svg" width="38" height="38" alt="" />Yang Lu</Link>
      <SiteSearch />
      <a href="mailto:YangLu.dev@gmail.com">Say hello <Icon name="arrow" size={15} /></a>
    </header>

    <div className="home-intro">
      <h1>A few things <span>in my orbit.</span></h1>
      <p>Tools I build for myself and stories from games I love.</p>
    </div>

    <nav className={`gravity-field${hasInteracted ? '' : ' gravity-field--arriving'}${gathered ? ' gravity-field--gathered' : ''}`} aria-label="Explore the site">
      <div className="gravity-orbits" aria-hidden="true"><span /><span /><span /><span /></div>
      <div className="gravity-center">
        <div className="gravity-disk" aria-hidden="true" />
        <button className="gravity-core" aria-expanded={!gathered} aria-controls="orbit-destinations"
          aria-label={gathered ? 'Expand navigation cards' : 'Gather navigation cards'} onClick={() => { setHasInteracted(true); setGathered(value => !value) }}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={gathered ? 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5' : 'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4'} />
          </svg>
          {gathered ? 'Expand' : 'Gather'}
        </button>
      </div>
      <div className="orbit-destinations" id="orbit-destinations" inert={gathered} aria-hidden={gathered}>
        {destinations.map((item, index) => <div key={item.id} className={`orbit-slot orbit-slot--${item.id}`}
          style={{ '--arrival': `${index * 24}ms`, '--tint': item.color } as CSSProperties}>
          <Link className={`orbit-card orbit-card--${item.id}`} to={item.to}>
            <Icon name={item.id} size={24} /><Icon name="arrow" size={15} />
            <h2>{item.title}</h2>
            <p>{item.note}</p>
          </Link>
        </div>)}
      </div>
    </nav>
    <footer className="home-footer"><span>Built for my own use. Open to yours.</span><a href="mailto:YangLu.dev@gmail.com">Bugs, ideas, or a hello <Icon name="arrow" size={13} /></a></footer>
  </main>
}
