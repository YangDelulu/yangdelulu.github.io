import { Link } from 'react-router-dom'
import { useEffect } from 'react'
import { storyCatalog } from '../../content/catalog'
import './stories.css'

export default function StoryLibrary() {
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [])
  return (
    <main className="story-library">
      <Link to="/" className="back-link">← Home</Link>
      <header className="story-library-header">
        <p className="story-eyebrow">The story so far</p>
        <h1>Worlds worth<br /><em>remembering.</em></h1>
        <p>The games end. Some stories stay with you. These are my retellings: a main path to follow, and a few doors left open along the way.</p>
      </header>
      <div className="story-shelf">
        {storyCatalog.map((story) => (
          <Link className="story-book" to={`/stories/${story.id}`} key={story.id}>
            <div className="story-book-art"><img src={story.cover} alt="" width="1200" height="720" /></div>
            <div className="story-book-copy">
              <p className="story-eyebrow">{story.games} <span>{story.period}</span></p>
              <h2>{story.title}</h2>
              <p>{story.description}</p>
              <span className="story-book-open">Read the story <span aria-hidden="true">↗</span></span>
            </div>
          </Link>
        ))}
      </div>
      <p className="story-library-note">Written to be read. Built to wander.</p>
    </main>
  )
}
