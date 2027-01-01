import { lazy, Suspense, useLayoutEffect } from 'react'
import { HashRouter, Link, NavigationType, Routes, Route, useLocation, useNavigationType } from 'react-router-dom'
import PageErrorBoundary from './components/PageErrorBoundary'
import Home from './pages/Home'
import { destinations } from './destinations'
import { storyCatalog } from './content/catalog'

const About = lazy(() => import('./pages/About'))
const BrailleArt = lazy(() => import('./pages/BrailleArt'))
const BgRemover = lazy(() => import('./pages/BgRemover'))
const ImagesToPdf = lazy(() => import('./pages/ImagesToPdf'))
const ColorPicker = lazy(() => import('./pages/ColorPicker'))
const UnitConverter = lazy(() => import('./pages/UnitConverter'))
const QrGenerator = lazy(() => import('./pages/QrGenerator'))
const TimeZones = lazy(() => import('./pages/TimeZones'))
const ImageEditor = lazy(() => import('./pages/ImageEditor'))
const StoryLibrary = lazy(() => import('./features/stories/StoryLibrary'))
const DestinyStory = lazy(() => import('./features/stories/DestinyStory'))
const ArknightsStory = lazy(() => import('./features/stories/ArknightsStory'))
const DotaCalculator = lazy(() => import('./features/dota/DotaCalculator'))
const Poe1Campaign = lazy(() => import('./pages/Poe1Campaign'))
const Poe2Campaign = lazy(() => import('./pages/Poe2Campaign'))
const DeadlockPlanner = lazy(() => import('./features/deadlock/DeadlockPlanner'))

function Pages() {
  const location = useLocation()
  const navigation = useNavigationType()
  useLayoutEffect(() => {
    const path = location.pathname
    const page = destinations.find(item => item.to === path)
    const story = storyCatalog.find(item => '/stories/' + item.id === path)
    const title = page?.title ?? story?.title
    document.title = title ? title + ' · Yang Lu' : 'Yang Lu'
    // Back/forward and chapter links have their own scroll restoration.
    if (navigation === NavigationType.Push && !story) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname, navigation])
  return (
    <PageErrorBoundary key={location.pathname}>
      <Suspense fallback={<p className="page-message" role="status">Loading page…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/stories" element={<StoryLibrary />} />
          <Route path="/stories/destiny" element={<DestinyStory />} />
          <Route path="/stories/arknights" element={<ArknightsStory />} />
          <Route path="/tools/braille-art" element={<BrailleArt />} />
          <Route path="/tools/bg-remover" element={<BgRemover />} />
          <Route path="/tools/images-to-pdf" element={<ImagesToPdf />} />
          <Route path="/tools/color-picker" element={<ColorPicker />} />
          <Route path="/tools/unit-converter" element={<UnitConverter />} />
          <Route path="/tools/qr-generator" element={<QrGenerator />} />
          <Route path="/tools/world-clock" element={<TimeZones />} />
          <Route path="/tools/image-editor" element={<ImageEditor />} />
          <Route path="/tools/dota" element={<DotaCalculator />} />
          <Route path="/tools/deadlock" element={<DeadlockPlanner />} />
          <Route path="/tools/poe1" element={<Poe1Campaign />} />
          <Route path="/tools/poe2" element={<Poe2Campaign />} />
          <Route path="*" element={<div className="page-message"><h1>Page not found</h1><Link to="/">Return home</Link></div>} />
        </Routes>
      </Suspense>
    </PageErrorBoundary>
  )
}

function App() {
  return (
    <HashRouter>
      <Pages />
    </HashRouter>
  )
}

export default App
