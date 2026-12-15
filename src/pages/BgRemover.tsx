import RectangleControls from '../components/RectangleControls'
import ImageUpload from '../components/ImageUpload'
import { useState, useRef, useCallback, useEffect } from 'react'
import PageNavigation from '../components/PageNavigation'
import { useImageUpload } from '../hooks/useImageUpload'
import './BgRemover.css'

type Tab = 'remove' | 'whiten'

function pixelRect(rect: { x: number, y: number, w: number, h: number }, width: number, height: number) {
  const x = Math.min(width - 1, Math.round(rect.x * width))
  const y = Math.min(height - 1, Math.round(rect.y * height))
  return {
    x, y,
    w: Math.max(1, Math.min(width - x, Math.round(rect.w * width))),
    h: Math.max(1, Math.min(height - y, Math.round(rect.h * height))),
  }
}

export default function BgRemover() {
  const [tab, setTab] = useState<Tab>('remove')

  // Shared image state
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [originalData, setOriginalData] = useState<ImageData | null>(null)
  const [tolerance, setTolerance] = useState(0)
  const [dimensions, setDimensions] = useState({ w: 0, h: 0 })
  const [hasImage, setHasImage] = useState(false)
  const [fileName, setFileName] = useState('')

  // Whiten tab: exclusion rectangle (normalized 0-1)
  const [excludeRect, setExcludeRect] = useState({ x: 0.3, y: 0.2, w: 0.4, h: 0.6 })
  const [dragging, setDragging] = useState<null | 'move' | 'nw' | 'ne' | 'sw' | 'se'>(null)
  const dragStart = useRef({ mx: 0, my: 0, rect: { x: 0, y: 0, w: 0, h: 0 } })
  const previewRef = useRef<HTMLDivElement>(null)

  const { loadImage, error } = useImageUpload((img, file) => {
    const canvas = canvasRef.current!
    canvas.width = img.width
    canvas.height = img.height
    setDimensions({ w: img.width, h: img.height })

    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    setOriginalData(ctx.getImageData(0, 0, img.width, img.height))
    setHasImage(true)
    setFileName(file.name.replace(/\.[^.]+$/, ''))
  })

  // Remove tab: make white-ish pixels transparent
  const processRemove = useCallback((tol: number) => {
    if (!originalData || !canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')!
    const copy = new ImageData(
      new Uint8ClampedArray(originalData.data),
      originalData.width,
      originalData.height,
    )
    const d = copy.data
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2]
      if (r >= 255 - tol && g >= 255 - tol && b >= 255 - tol) {
        d[i + 3] = 0
      }
    }
    ctx.clearRect(0, 0, copy.width, copy.height)
    ctx.putImageData(copy, 0, 0)
  }, [originalData])

  // Whiten tab: push light-ish pixels to white, but only outside the exclusion rect
  const processWhiten = useCallback((tol: number, rect: typeof excludeRect) => {
    if (!originalData || !canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')!
    const copy = new ImageData(
      new Uint8ClampedArray(originalData.data),
      originalData.width,
      originalData.height,
    )
    const d = copy.data
    const imgW = originalData.width
    const imgH = originalData.height

    // Exclusion rect in pixel coords
    const { x: ex, y: ey, w: ew, h: eh } = pixelRect(rect, imgW, imgH)

    for (let py = 0; py < imgH; py++) {
      for (let px = 0; px < imgW; px++) {
        // Skip pixels inside exclusion rectangle
        if (px >= ex && px < ex + ew && py >= ey && py < ey + eh) continue

        const i = (py * imgW + px) * 4
        const r = d[i], g = d[i + 1], b = d[i + 2]
        if (r >= 255 - tol && g >= 255 - tol && b >= 255 - tol) {
          d[i] = 255
          d[i + 1] = 255
          d[i + 2] = 255
        }
      }
    }
    ctx.clearRect(0, 0, copy.width, copy.height)
    ctx.putImageData(copy, 0, 0)
  }, [originalData])

  const process = useCallback(() => {
    if (tab === 'remove') {
      processRemove(tolerance)
    } else {
      processWhiten(tolerance, excludeRect)
    }
  }, [tab, tolerance, excludeRect, processRemove, processWhiten])

  // Re-process when image loads or tab/tolerance/rect changes
  const prevOriginal = useRef<ImageData | null>(null)
  const prevTab = useRef<Tab>(tab)
  const prevTol = useRef(tolerance)
  const prevRect = useRef(excludeRect)

  useEffect(() => {
    if (!originalData) return
    const changed =
      originalData !== prevOriginal.current ||
      tab !== prevTab.current ||
      tolerance !== prevTol.current ||
      excludeRect !== prevRect.current
    if (changed) {
      prevOriginal.current = originalData
      prevTab.current = tab
      prevTol.current = tolerance
      prevRect.current = excludeRect
      process()
    }
  }, [originalData, tab, tolerance, excludeRect, process])

  const handleToleranceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTolerance(Number(e.target.value))
  }

  // Reset tolerance when switching tabs
  const switchTab = (t: Tab) => {
    if (t === tab) return
    setTab(t)
    setTolerance(0)
  }

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    const suffix = tab === 'remove' ? '-nobg' : '-whitened'
    link.download = `${fileName || 'image'}${suffix}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  // --- Exclusion rectangle drag logic ---
  const getRelativePos = (e: React.PointerEvent | PointerEvent) => {
    const el = previewRef.current
    if (!el) return { rx: 0, ry: 0 }
    const canvas = canvasRef.current!
    const canvasRect = canvas.getBoundingClientRect()
    return {
      rx: (e.clientX - canvasRect.left) / canvasRect.width,
      ry: (e.clientY - canvasRect.top) / canvasRect.height,
    }
  }

  const HANDLE_SIZE = 0.03 // normalized handle hit area

  const getHitZone = (rx: number, ry: number): typeof dragging => {
    const r = excludeRect
    const nearLeft = Math.abs(rx - r.x) < HANDLE_SIZE
    const nearRight = Math.abs(rx - (r.x + r.w)) < HANDLE_SIZE
    const nearTop = Math.abs(ry - r.y) < HANDLE_SIZE
    const nearBottom = Math.abs(ry - (r.y + r.h)) < HANDLE_SIZE

    if (nearLeft && nearTop) return 'nw'
    if (nearRight && nearTop) return 'ne'
    if (nearLeft && nearBottom) return 'sw'
    if (nearRight && nearBottom) return 'se'
    if (rx > r.x && rx < r.x + r.w && ry > r.y && ry < r.y + r.h) return 'move'
    return null
  }

  const handleMouseDown = (e: React.PointerEvent) => {
    if (tab !== 'whiten' || !hasImage) return
    const { rx, ry } = getRelativePos(e)
    const zone = getHitZone(rx, ry)
    if (!zone) return
    e.preventDefault()
    setDragging(zone)
    dragStart.current = { mx: rx, my: ry, rect: { ...excludeRect } }
  }

  useEffect(() => {
    if (!dragging) return

    const handleMove = (e: PointerEvent) => {
      const { rx, ry } = getRelativePos(e)
      const { mx, my, rect: sr } = dragStart.current
      const dx = rx - mx
      const dy = ry - my

      const newRect = { ...sr }

      if (dragging === 'move') {
        newRect.x = Math.max(0, Math.min(1 - sr.w, sr.x + dx))
        newRect.y = Math.max(0, Math.min(1 - sr.h, sr.y + dy))
      } else {
        if (dragging === 'nw' || dragging === 'sw') {
          const newX = Math.max(0, Math.min(sr.x + sr.w - 0.05, sr.x + dx))
          newRect.w = sr.w - (newX - sr.x)
          newRect.x = newX
        }
        if (dragging === 'ne' || dragging === 'se') {
          newRect.w = Math.max(0.05, Math.min(1 - sr.x, sr.w + dx))
        }
        if (dragging === 'nw' || dragging === 'ne') {
          const newY = Math.max(0, Math.min(sr.y + sr.h - 0.05, sr.y + dy))
          newRect.h = sr.h - (newY - sr.y)
          newRect.y = newY
        }
        if (dragging === 'sw' || dragging === 'se') {
          newRect.h = Math.max(0.05, Math.min(1 - sr.y, sr.h + dy))
        }
      }

      setExcludeRect(newRect)
    }

    const handleUp = () => setDragging(null)

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleUp)
    return () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleUp)
    }
  }, [dragging])

  return (
    <main className="tool-page bgr-page">
      <PageNavigation section="Small tools" />

      <h1 className="bgr-title">Simple White BG Editor</h1>

      <p>{tab === 'remove'
        ? 'Make white pixels transparent. Increase tolerance to include off-white shades.'
        : 'Brighten light pixels to pure white. Move or resize the box to protect part of the image.'}</p>
      {error && <p className="tool-error" role="alert">{error}</p>}

      {/* Tabs */}
      <div className="bgr-tabs">
        <button
          className={`bgr-tab ${tab === 'remove' ? 'bgr-tab--active' : ''}`}
          aria-pressed={tab === 'remove'}
          onClick={() => switchTab('remove')}
        >
          Remove White BG
        </button>
        <button
          className={`bgr-tab ${tab === 'whiten' ? 'bgr-tab--active' : ''}`}
          aria-pressed={tab === 'whiten'}
          onClick={() => switchTab('whiten')}
        >
          Whiten Background
        </button>
      </div>

      <ImageUpload compact={hasImage} onFile={loadImage} />

      {/* Controls */}
      {hasImage && (
        <div className="bgr-controls">
          <div className="bgr-slider-row">
            <label htmlFor="tolerance">Tolerance</label>
            <input
              id="tolerance"
              type="range"
              min={0}
              max={200}
              value={tolerance}
              onChange={handleToleranceChange}
            />
            <span className="bgr-tol-value">{tolerance}</span>
          </div>
          <p className="bgr-hint">
            {tab === 'remove'
              ? '0 = only perfect white (#fff). Higher values catch near-white pixels too.'
              : '0 = only perfect white. Higher values whiten more light-ish pixels outside the exclusion zone.'}
          </p>
          {tab === 'whiten' && <RectangleControls label="Protected area"
            width={dimensions.w} height={dimensions.h}
            rect={pixelRect(excludeRect, dimensions.w, dimensions.h)}
            onChange={({ x, y, w, h }) => setExcludeRect({
              x: x / dimensions.w, y: y / dimensions.h, w: w / dimensions.w, h: h / dimensions.h,
            })} />}
          <button className="bgr-download" onClick={download}>
            Download PNG
          </button>
        </div>
      )}

      {/* Preview */}
      <div
        ref={previewRef}
        className={`bgr-preview ${hasImage ? 'bgr-preview--visible' : ''}`}
        onPointerDown={handleMouseDown}
        style={{ cursor: tab === 'whiten' && hasImage ? (dragging ? 'grabbing' : 'default') : 'default' }}
      >
        <div className="bgr-canvas-wrapper">
          <canvas ref={canvasRef} />
          {/* Exclusion rectangle overlay (whiten tab only) */}
          {tab === 'whiten' && hasImage && (
            <div
              className="bgr-exclude-rect"
              style={{
                left: `${excludeRect.x * 100}%`,
                top: `${excludeRect.y * 100}%`,
                width: `${excludeRect.w * 100}%`,
                height: `${excludeRect.h * 100}%`,
              }}
            >
              <div className="bgr-handle bgr-handle--nw" />
              <div className="bgr-handle bgr-handle--ne" />
              <div className="bgr-handle bgr-handle--sw" />
              <div className="bgr-handle bgr-handle--se" />
              <span className="bgr-exclude-label">exclude</span>
            </div>
          )}
        </div>
        {hasImage && (
          <p className="bgr-dims">{dimensions.w} &times; {dimensions.h}</p>
        )}
      </div>
    </main>
  )
}
