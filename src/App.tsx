import { lazy, Suspense } from 'react'
import { HashRouter, Link, Routes, Route, useLocation } from 'react-router-dom'
import PageErrorBoundary from './components/PageErrorBoundary'
import Home from './pages/Home'

const About = lazy(() => import('./pages/About'))
const BgRemover = lazy(() => import('./pages/BgRemover'))
const ImagesToPdf = lazy(() => import('./pages/ImagesToPdf'))
const ColorPicker = lazy(() => import('./pages/ColorPicker'))
const StarForce = lazy(() => import('./pages/StarForce'))
const UnitConverter = lazy(() => import('./pages/UnitConverter'))
const QrGenerator = lazy(() => import('./pages/QrGenerator'))
const TimeZones = lazy(() => import('./pages/TimeZones'))
const ImageEditor = lazy(() => import('./pages/ImageEditor'))
const StoryLibrary = lazy(() => import('./features/stories/StoryLibrary'))
const DestinyStory = lazy(() => import('./features/stories/DestinyStory'))
const ArknightsStory = lazy(() => import('./features/stories/ArknightsStory'))
const DotaCalculator = lazy(() => import('./features/dota/DotaCalculator'))
const DeadlockPlanner = lazy(() => import('./features/deadlock/DeadlockPlanner'))

function Pages() {
  const location = useLocation()
  return (
    <PageErrorBoundary key={location.pathname}>
      <Suspense fallback={<p className="page-message" role="status">Loading page…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/stories" element={<StoryLibrary />} />
          <Route path="/stories/destiny" element={<DestinyStory />} />
          <Route path="/stories/arknights" element={<ArknightsStory />} />
          <Route path="/tools/bg-remover" element={<BgRemover />} />
          <Route path="/tools/images-to-pdf" element={<ImagesToPdf />} />
          <Route path="/tools/color-picker" element={<ColorPicker />} />
          <Route path="/tools/star-force" element={<StarForce />} />
          <Route path="/tools/unit-converter" element={<UnitConverter />} />
          <Route path="/tools/qr-generator" element={<QrGenerator />} />
          <Route path="/tools/world-clock" element={<TimeZones />} />
          <Route path="/tools/image-editor" element={<ImageEditor />} />
          <Route path="/tools/dota" element={<DotaCalculator />} />
          <Route path="/tools/deadlock" element={<DeadlockPlanner />} />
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
