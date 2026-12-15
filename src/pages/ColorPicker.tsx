import ImageUpload from '../components/ImageUpload'
import { useState, useRef, useEffect } from 'react'
import PageNavigation from '../components/PageNavigation'
import { useImageUpload } from '../hooks/useImageUpload'
import './ColorPicker.css'

interface SavedColor {
  hex: string
  rgb: string
}

export default function ColorPicker() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [hasImage, setHasImage] = useState(false)
  const [hoveredColor, setHoveredColor] = useState<{ hex: string; rgb: string } | null>(null)
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null)
  const [savedColors, setSavedColors] = useState<SavedColor[]>([])
  const [copied, setCopied] = useState<string | null>(null)

  // Zoom lens
  const lensCanvasRef = useRef<HTMLCanvasElement>(null)
  const LENS_SIZE = 120
  const ZOOM = 8 // how many pixels to show across the lens
  const PIXEL_SIZE = LENS_SIZE / ZOOM

  const { loadImage, error, setError } = useImageUpload((img) => {
    const canvas = canvasRef.current!
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    setHasImage(true)
    setHoveredColor(null)
    setCursorPos(null)
    setSavedColors([])
  })

  const getPixelColor = (canvas: HTMLCanvasElement, clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const px = Math.max(0, Math.min(canvas.width - 1, Math.floor((clientX - rect.left) * scaleX)))
    const py = Math.max(0, Math.min(canvas.height - 1, Math.floor((clientY - rect.top) * scaleY)))
    const ctx = canvas.getContext('2d')!
    const pixel = ctx.getImageData(px, py, 1, 1).data
    return { r: pixel[0], g: pixel[1], b: pixel[2], px, py }
  }

  const toHex = (r: number, g: number, b: number) =>
    '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')

  const drawLens = (canvas: HTMLCanvasElement, px: number, py: number) => {
    const lens = lensCanvasRef.current
    if (!lens) return
    const lctx = lens.getContext('2d')!
    lens.width = LENS_SIZE
    lens.height = LENS_SIZE

    const ctx = canvas.getContext('2d')!
    const half = Math.floor(ZOOM / 2)

    // Draw zoomed pixels
    for (let dy = 0; dy < ZOOM; dy++) {
      for (let dx = 0; dx < ZOOM; dx++) {
        const sx = px - half + dx
        const sy = py - half + dy
        if (sx >= 0 && sx < canvas.width && sy >= 0 && sy < canvas.height) {
          const pixel = ctx.getImageData(sx, sy, 1, 1).data
          lctx.fillStyle = `rgb(${pixel[0]},${pixel[1]},${pixel[2]})`
        } else {
          lctx.fillStyle = '#1a1a2e'
        }
        lctx.fillRect(dx * PIXEL_SIZE, dy * PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE)
      }
    }

    // Draw grid lines
    lctx.strokeStyle = 'rgba(255,255,255,0.15)'
    lctx.lineWidth = 0.5
    for (let i = 0; i <= ZOOM; i++) {
      lctx.beginPath()
      lctx.moveTo(i * PIXEL_SIZE, 0)
      lctx.lineTo(i * PIXEL_SIZE, LENS_SIZE)
      lctx.stroke()
      lctx.beginPath()
      lctx.moveTo(0, i * PIXEL_SIZE)
      lctx.lineTo(LENS_SIZE, i * PIXEL_SIZE)
      lctx.stroke()
    }

    // Highlight center pixel
    const cx = half * PIXEL_SIZE
    const cy = half * PIXEL_SIZE
    lctx.strokeStyle = '#fff'
    lctx.lineWidth = 2
    lctx.strokeRect(cx + 1, cy + 1, PIXEL_SIZE - 2, PIXEL_SIZE - 2)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    const canvas = canvasRef.current
    if (!canvas || !hasImage) return

    const { r, g, b, px, py } = getPixelColor(canvas, e.clientX, e.clientY)
    const hex = toHex(r, g, b)
    const rgb = `rgb(${r}, ${g}, ${b})`

    setHoveredColor({ hex, rgb })

    // Position cursor relative to canvas wrapper
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX + LENS_SIZE + 28 > window.innerWidth ? e.clientX - LENS_SIZE - 24 : e.clientX + 20
    const y = e.clientY < LENS_SIZE + 28 ? e.clientY + 20 : e.clientY - LENS_SIZE - 24
    setCursorPos({ x: x - rect.left, y: y - rect.top })

    drawLens(canvas, px, py)
  }

  const handleClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current
    if (!canvas || !hasImage) return

    const { r, g, b } = getPixelColor(canvas, e.clientX, e.clientY)
    const hex = toHex(r, g, b)
    const rgb = `rgb(${r}, ${g}, ${b})`

    setHoveredColor({ hex, rgb })
    setCursorPos(null)

    // Don't add duplicates
    if (!savedColors.some((c) => c.hex === hex)) {
      setSavedColors((prev) => [...prev, { hex, rgb }])
    }
  }

  const handleMouseLeave = () => {
    setCursorPos(null)
  }

  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current) }, [])
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setError('')
      setCopied(text)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(null), 1200)
    } catch {
      setCopied(null)
      setError('Could not copy. Please copy the displayed color manually.')
    }
  }

  const removeColor = (hex: string) => {
    setSavedColors((prev) => prev.filter((c) => c.hex !== hex))
  }

  return (
    <main className="tool-page cp-page">
      <PageNavigation section="Small tools" />

      <h1 className="cp-title">Color Picker</h1>
      <p className="cp-desc">
        Hover to inspect a pixel. Click or tap to save its color, then copy the HEX or RGB value.
      </p>

      {error && <p className="tool-error" role="alert">{error}</p>}

      <ImageUpload compact={hasImage} onFile={loadImage} />

      {/* Live color readout */}
      {hasImage && (
        <div className="cp-readout">
          {hoveredColor ? <>
            <div className="cp-swatch" style={{ background: hoveredColor.hex }} />
            <span className="cp-hex">{hoveredColor.hex}</span>
            <span className="cp-rgb">{hoveredColor.rgb}</span>
          </> : <span>Pick a color from the image</span>}
        </div>
      )}

      {/* Canvas with zoom lens */}
      <div
        className="cp-canvas-wrapper"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        style={{ display: hasImage ? 'inline-block' : 'none' }}
      >
        <canvas ref={canvasRef} className="cp-canvas" />

          {/* Zoom lens follows cursor */}
          {hasImage && (
            <div
              className="cp-lens"
              style={{
                display: cursorPos ? 'block' : 'none',
                left: cursorPos?.x,
                top: cursorPos?.y,
              }}
            >
              <canvas ref={lensCanvasRef} width={LENS_SIZE} height={LENS_SIZE} />
              {hoveredColor && (
                <div
                  className="cp-lens-color-bar"
                  style={{ background: hoveredColor.hex }}
                />
              )}
            </div>
          )}
      </div>

      {/* Saved palette */}
      {savedColors.length > 0 && (
        <div className="cp-palette">
          <h2 className="cp-palette-title">Saved Colors</h2>
          <div className="cp-palette-grid">
            {savedColors.map((color) => (
              <div key={color.hex} className="cp-palette-item">
                <div className="cp-palette-swatch" style={{ background: color.hex }} />
                <div className="cp-palette-info">
                  <button
                    className={`cp-palette-value ${copied === color.hex ? 'cp-palette-value--copied' : ''}`}
                    onClick={() => { void copyToClipboard(color.hex) }}
                    title="Copy hex"
                  >
                    {copied === color.hex ? 'Copied!' : color.hex}
                  </button>
                  <button
                    className={`cp-palette-value cp-palette-value--rgb ${copied === color.rgb ? 'cp-palette-value--copied' : ''}`}
                    onClick={() => { void copyToClipboard(color.rgb) }}
                    title="Copy rgb"
                  >
                    {copied === color.rgb ? 'Copied!' : color.rgb}
                  </button>
                </div>
                <button
                  className="cp-palette-remove"
                  onClick={() => removeColor(color.hex)}
                  aria-label="Remove"
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  )
}
