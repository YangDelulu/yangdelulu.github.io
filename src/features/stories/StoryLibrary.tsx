import { Link } from 'react-router-dom'
import PageNavigation from '../../components/PageNavigation'
import { storyCatalog } from '../../content/catalog'
import './stories.css'

export default function StoryLibrary() {
  return (
    <main className="story-library">
      <PageNavigation section="Stories" />
      <header className="story-library-header">
        <p className="story-eyebrow">The story so far</p>
        <h1>Worlds worth<br /><em>remembering.</em></h1>
        <p>Follow the main story of each game in reveal order. Open side stories along the way and pick up where you left off.</p>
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
    </main>
  )
}
