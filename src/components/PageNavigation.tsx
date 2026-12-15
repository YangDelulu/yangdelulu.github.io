import SiteSearch from './SiteSearch'
import { Link } from 'react-router-dom'

export default function PageNavigation({ section }: { section: string }) {
  return <nav className="site-navigation" aria-label="Page navigation">
    <Link to="/" className="back-link">← Home</Link>
    <span>{section}</span>
    <SiteSearch />
  </nav>
}
