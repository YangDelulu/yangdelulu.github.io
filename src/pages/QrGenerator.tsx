import { useState, useRef, useLayoutEffect } from 'react'
import PageNavigation from '../components/PageNavigation'
import QRCode from 'qrcode'
import Icon from '../components/Icon'
import './QrGenerator.css'

export default function QrGenerator() {
  const [text, setText] = useState('')
  const [sizeInput, setSizeInput] = useState('300')
  const size = Number(sizeInput)
  const validSize = Number.isInteger(size) && size >= 100 && size <= 1000
  const [fgColor, setFgColor] = useState('#000000')
  const [bgColor, setBgColor] = useState('#ffffff')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState('')
  const invalid = !validSize ? 'Enter a whole number from 100 to 1000 px.'
    : fgColor === bgColor ? 'Choose different foreground and background colors.' : ''
  const hasQR = !!text.trim() && !invalid && !error

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    setError('')
    if (invalid || !text.trim() || !canvas) return
    QRCode.toCanvas(canvas, text, {
      width: size,
      margin: 4,
      color: { dark: fgColor, light: bgColor },
    }, err => {
      // The renderer forces both CSS dimensions to the export size.
      canvas.style.removeProperty('height')
      if (err) setError('Could not create this code. Try shorter text or a shorter URL.')
      else if (canvas.width > size) setError('This code needs more pixels. Increase the size or shorten the text.')
    })
  }, [text, size, fgColor, bgColor, invalid])

  const download = (format: 'png' | 'svg') => {
    if (!hasQR) return

    if (format === 'svg') {
      QRCode.toString(text, {
        type: 'svg',
        width: size,
        margin: 4,
        color: { dark: fgColor, light: bgColor },
      }, (err, svg) => {
        if (err || !svg) {
          setError('Could not export the SVG. Try shorter text.')
          return
        }
        const blob = new Blob([svg], { type: 'image/svg+xml' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.download = 'qrcode.svg'
        link.href = url
        link.click()
        URL.revokeObjectURL(url)
      })
    } else {
      const canvas = canvasRef.current
      if (!canvas) return
      const link = document.createElement('a')
      link.download = 'qrcode.png'
      link.href = canvas.toDataURL('image/png')
      link.click()
    }
  }

  return (
    <main className="tool-page qr-page">
      <PageNavigation section="Small tools" />

      <h1 className="qr-title">QR Code Generator</h1>
      <p className="qr-desc">Turn text or a link into a downloadable PNG or SVG. Use dark ink on a light background for easy scanning.</p>

      <div className="qr-layout">
        {/* Controls */}
        <div className="qr-controls">
          <textarea
            aria-label="Text or URL"
            className="qr-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Enter text or URL..."
            rows={4}
          />

          <div className="qr-options">
            <div className="qr-option">
              <label htmlFor="qr-size">Size</label>
              <input
                id="qr-size"
                type="number"
                min={100}
                max={1000}
                aria-invalid={!validSize}
                value={sizeInput}
                onChange={(e) => setSizeInput(e.target.value)}
              />
              <span className="qr-unit">px</span>
            </div>

            <div className="qr-option">
              <label htmlFor="qr-fg">Foreground</label>
              <input
                id="qr-fg"
                type="color"
                value={fgColor}
                onChange={(e) => setFgColor(e.target.value)}
              />
              <span className="qr-color-value">{fgColor}</span>
            </div>

            <div className="qr-option">
              <label htmlFor="qr-bg">Background</label>
              <input
                id="qr-bg"
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
              />
              <span className="qr-color-value">{bgColor}</span>
            </div>
          </div>

          {(invalid || error) && <p role="alert" className="tool-error">{invalid || error}</p>}
          {hasQR && (
            <div className="qr-downloads">
              <button className="qr-download" onClick={() => download('png')}>
                Download PNG
              </button>
              <button className="qr-download qr-download--alt" onClick={() => download('svg')}>
                Download SVG
              </button>
            </div>
          )}
        </div>

        {/* Preview */}
        <div className="qr-preview">
          <canvas
            ref={canvasRef} aria-label="QR code preview"
            style={{ display: hasQR ? 'block' : 'none' }}
          />
          {!hasQR && (
            <div className="qr-placeholder">
              <Icon name="qr" size={60} />
              QR code preview
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
