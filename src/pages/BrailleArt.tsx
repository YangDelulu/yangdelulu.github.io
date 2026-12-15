import { useEffect, useMemo, useRef, useState } from 'react'
import ImageUpload from '../components/ImageUpload'
import PageNavigation from '../components/PageNavigation'
import { useImageUpload } from '../hooks/useImageUpload'
import { brailleText } from '../lib/braille'
import './BrailleArt.css'

const maxColumns = 200

function sampleImage(image: HTMLImageElement, columns: number) {
  // A monospace text cell is about twice as tall as it is wide.
  const rows = Math.max(1, Math.round(columns * image.naturalHeight / image.naturalWidth / 2))
  if (!Number.isFinite(rows) || rows > 400) return null
  const canvas = document.createElement('canvas')
  canvas.width = columns * 2
  canvas.height = rows * 3
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

// Draw the encoded characters so the preview works even on devices missing a Braille font.
function DotPreview({ text }: { text: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const lines = text.split('\n')
    const el = canvas.current!
    const step = Math.min(20, Math.floor(1600 / Math.max(lines[0].length * 2, lines.length * 4)))
    el.width = lines[0].length * step * 2
    el.height = lines.length * step * 4
    const ctx = el.getContext('2d')!
    ctx.fillStyle = '#ffe0ac'
    for (const [row, line] of lines.entries()) {
      for (let col = 0; col < line.length; col++) {
        const mask = line.charCodeAt(col) - 0x2800
        for (let bit = 0; bit < 6; bit++) {
          if (!(mask & (1 << bit))) continue
          const x = col * 2 + Math.floor(bit / 3) + .5
          const y = row * 4 + bit % 3 + 1
          ctx.beginPath()
          ctx.arc(x * step, y * step, step * .36, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
  }, [text])
  return <canvas ref={canvas} role="img" aria-label="Six-dot preview of the image" />
}

export default function BrailleArt() {
  const [sample, setSample] = useState<HTMLImageElement | null>(null)
  const [sampleFailed, setSampleFailed] = useState(false)
  const [upload, setUpload] = useState<HTMLImageElement | null>(null)
  const [columns, setColumns] = useState(64)
  const [draft, setDraft] = useState<string | null>(null)
  const [brightness, setBrightness] = useState(0)
  const [dither, setDither] = useState(true)
  const [invert, setInvert] = useState(false)
  const [raw, setRaw] = useState(false)
  const [feedback, setFeedback] = useState('')
  const { loadImage, error } = useImageUpload(setUpload)

  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const file = event.clipboardData?.files[0]
      if (file?.type.startsWith('image/') && !document.querySelector('dialog[open]')) {
        event.preventDefault()
        loadImage(file)
      }
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  }, [loadImage])

  const source = upload ?? sample
  const result = useMemo(() => {
    if (!source) return { message: sampleFailed ? 'Choose an image to begin.' : 'Loading sample…' }
    try {
      const pixels = sampleImage(source, columns)
      return pixels ? { pixels } : { message: 'Over 400 lines. Reduce the width or crop the image.' }
    } catch {
      return { message: 'Could not read this image. Try a PNG or JPEG.' }
    }
  }, [source, columns, sampleFailed])
  const { pixels } = result
  const text = useMemo(() => pixels ? brailleText(pixels, brightness, invert, dither) : '', [pixels, brightness, invert, dither])
  useEffect(() => {
    setFeedback('')
  }, [text])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setFeedback('Copied!')
    } catch {
      setRaw(true)
      setFeedback('Clipboard unavailable. Select the text above to copy it.')
    }
  }

  const download = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    link.download = 'braille-art.txt'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return <main className="tool-page braille">
    <PageNavigation section="Small tools" />
    <h1>Braille art</h1>
    <p>Turn images into six-dot Unicode text. Drop or paste an image, or try the sample.</p>
    <div className="braille-layout">
      <section className="braille-controls" aria-label="Image and settings">
        <div className="braille-source">
          <img src={upload?.src ?? '/braille-planet.svg'} alt={upload ? 'Original image' : 'Sample ringed planet'}
            onError={() => setSampleFailed(true)} onLoad={event => { if (!upload) setSample(event.currentTarget) }} />
          <ImageUpload compact onFile={loadImage} />
        </div>
        {error && <p className="tool-error" role="alert">{error}</p>}
        <div className="braille-control">
          <label htmlFor="columns">Width <span>characters</span></label>
          <input aria-label="Character width" type="number" inputMode="numeric" min={1} max={maxColumns}
            value={draft ?? columns} onBlur={() => setDraft(null)}
            onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}
            onChange={event => {
              setDraft(event.target.value)
              if (event.target.value) setColumns(Math.min(maxColumns, Math.max(1, Math.round(event.target.valueAsNumber))))
            }} />
          <input id="columns" type="range" min={1} max={maxColumns} value={columns} onChange={event => setColumns(Number(event.target.value))} />
        </div>
        <div className="braille-control">
          <label htmlFor="brightness">Brightness</label>
          <output htmlFor="brightness">{brightness}</output>
          <input id="brightness" type="range" min={-100} max={100} value={brightness} onChange={event => setBrightness(Number(event.target.value))} />
        </div>
        <div className="braille-options">
          <label><input type="checkbox" checked={dither} onChange={event => setDither(event.target.checked)} /> Dither</label>
          <label><input type="checkbox" checked={invert} onChange={event => setInvert(event.target.checked)} /> Invert</label>
        </div>
      </section>
      <section className="braille-result" aria-label="Generated art">
        <div className="braille-toolbar">
          <div>
            <button aria-pressed={!raw} onClick={() => setRaw(false)}>Preview</button>
            <button aria-pressed={raw} onClick={() => setRaw(true)}>Text</button>
          </div>
          {pixels && <span>{columns} × {pixels.height / 3} · {text.length.toLocaleString()} chars</span>}
        </div>
        <div className="braille-output">
          {text ? raw ? <textarea readOnly spellCheck={false} aria-label="Braille text" value={text} wrap="off"
            onFocus={event => event.target.select()} /> : <DotPreview text={text} />
            : <p role={source ? 'alert' : 'status'}>{result.message}</p>}
        </div>
        <div className="braille-actions">
          <button disabled={!text} onClick={() => { void copy() }}>Copy text</button>
          <button disabled={!text} onClick={download}>Save .txt</button>
          <span role="status">{feedback}</span>
        </div>
      </section>
    </div>
    <p className="braille-hint">For best results, paste into a monospaced text block with line wrapping off.</p>
  </main>
}
