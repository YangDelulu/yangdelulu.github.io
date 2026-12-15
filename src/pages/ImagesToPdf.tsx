import ImageUpload from '../components/ImageUpload'
import { useState, useCallback, useRef, useEffect } from 'react'
import PageNavigation from '../components/PageNavigation'
import './ImagesToPdf.css'

interface ImageEntry {
  id: string
  file: File
  url: string
  rotation: number
}

let nextId = 0

export default function ImagesToPdf() {
  const [images, setImages] = useState<ImageEntry[]>([])
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4')
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const busyRef = useRef(false)
  const urls = useRef(new Set<string>())
  useEffect(() => {
    const ownedUrls = urls.current
    return () => { ownedUrls.forEach((url) => URL.revokeObjectURL(url)); ownedUrls.clear() }
  }, [])
  const dragItem = useRef<number | null>(null)

  const addFiles = useCallback((files: FileList | File[]) => {
    if (busyRef.current) return
    setError('')
    const newEntries: ImageEntry[] = []
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue
      const url = URL.createObjectURL(file)
      urls.current.add(url)
      newEntries.push({
        id: `img-${nextId++}`,
        file,
        url,
        rotation: 0,
      })
    }
    if (newEntries.length < files.length) setError('Only image files can be added. Other files were skipped.')
    setImages((prev) => [...prev, ...newEntries])
  }, [])

  const removeImage = (id: string) => {
    if (busyRef.current) return
    const entry = images.find((e) => e.id === id)
    if (entry) { URL.revokeObjectURL(entry.url); urls.current.delete(entry.url) }
    setImages((prev) => prev.filter((e) => e.id !== id))
  }

  const rotateImage = (id: string) => {
    if (busyRef.current) return
    setImages((prev) =>
      prev.map((e) => (e.id === id ? { ...e, rotation: (e.rotation + 90) % 360 } : e))
    )
  }

  const moveImage = (from: number, to: number) => {
    if (busyRef.current || from === to || to < 0 || to >= images.length) return
    setImages((prev) => {
      const copy = [...prev]
      const [moved] = copy.splice(from, 1)
      copy.splice(to, 0, moved)
      return copy
    })
  }

  const loadImg = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = url
    })

  // Flatten transparency onto white and apply rotation
  const flattenImg = (img: HTMLImageElement, rotation: number): HTMLCanvasElement => {
    const swapped = rotation === 90 || rotation === 270
    const w = swapped ? img.height : img.width
    const h = swapped ? img.width : img.height
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.translate(w / 2, h / 2)
    ctx.rotate((rotation * Math.PI) / 180)
    ctx.drawImage(img, -img.width / 2, -img.height / 2)
    return canvas
  }

  const generate = async () => {
    if (images.length === 0 || busyRef.current) return
    busyRef.current = true
    setGenerating(true)
    setError('')

    try {
      const { jsPDF, createImagePdf, addImagePage } = await import('../lib/imagePdf')
      if (pageSize === 'fit') {
        const firstImg = await loadImg(images[0].url)
        const firstCanvas = flattenImg(firstImg, images[0].rotation)
        const pdf = createImagePdf(firstCanvas.width, firstCanvas.height)
        pdf.addImage(firstCanvas, 'JPEG', 0, 0, firstCanvas.width, firstCanvas.height)

        for (let i = 1; i < images.length; i++) {
          const img = await loadImg(images[i].url)
          const canvas = flattenImg(img, images[i].rotation)
          addImagePage(pdf, canvas.width, canvas.height)
          pdf.addImage(canvas, 'JPEG', 0, 0, canvas.width, canvas.height)
        }
        pdf.save('images.pdf')
      } else {
        const pdf = new jsPDF({ unit: 'mm', format: pageSize })

        for (let i = 0; i < images.length; i++) {
          if (i > 0) pdf.addPage()
          const img = await loadImg(images[i].url)
          const canvas = flattenImg(img, images[i].rotation)

          const pageW = pdf.internal.pageSize.getWidth()
          const pageH = pdf.internal.pageSize.getHeight()
          const margin = 10
          const maxW = pageW - margin * 2
          const maxH = pageH - margin * 2

          const ratio = Math.min(maxW / canvas.width, maxH / canvas.height)
          const w = canvas.width * ratio
          const h = canvas.height * ratio
          const x = (pageW - w) / 2
          const y = (pageH - h) / 2

          pdf.addImage(canvas, 'JPEG', x, y, w, h)
        }
        pdf.save('images.pdf')
      }
    } catch {
      setError('Could not create the PDF. Remove any unreadable images and try again.')
    } finally {
      busyRef.current = false
      setGenerating(false)
    }
  }

  return (
    <main className="tool-page i2p-page">
      <PageNavigation section="Small tools" />

      <h1 className="i2p-title">Images to PDF</h1>
      <p className="i2p-desc">
        Combine multiple images into a single PDF. Drag or use the arrows to reorder pages.
      </p>

      {error && <p className="tool-error" role="alert">{error}</p>}

      <ImageUpload multiple compact={images.length > 0} disabled={generating} onFiles={addFiles} />

      {/* Image list */}
      {images.length > 0 && (
        <>
          <div className="i2p-list">
            {images.map((entry, idx) => (
              <div
                key={entry.id}
                className="i2p-item"
                draggable={!generating}
                onDragStart={() => { dragItem.current = idx }}
                onDragEnd={() => { dragItem.current = null }}
                onDrop={event => {
                  event.preventDefault()
                  if (dragItem.current !== null) moveImage(dragItem.current, idx)
                }}
                onDragOver={(e) => e.preventDefault()}
              >
                <span className="i2p-item-handle">&#x2630;</span>
                <img
                  src={entry.url}
                  alt=""
                  className="i2p-item-thumb"
                  style={{ transform: `rotate(${entry.rotation}deg)` }}
                />
                <span className="i2p-item-name">{entry.file.name}</span>
                <button className="i2p-item-move" disabled={generating || idx === 0}
                  aria-label={`Move ${entry.file.name} up`} onClick={() => moveImage(idx, idx - 1)}>↑</button>
                <button className="i2p-item-move" disabled={generating || idx === images.length - 1}
                  aria-label={`Move ${entry.file.name} down`} onClick={() => moveImage(idx, idx + 1)}>↓</button>
                <button
                  className="i2p-item-rotate"
                  onClick={() => rotateImage(entry.id)}
                  disabled={generating}
                  aria-label="Rotate"
                  title="Rotate 90°"
                >
                  &#x21bb;
                </button>
                <button
                  className="i2p-item-remove"
                  onClick={() => removeImage(entry.id)}
                  disabled={generating}
                  aria-label="Remove"
                >
                  &times;
                </button>
              </div>
            ))}
          </div>

          {/* Controls */}
          <div className="i2p-controls">
            <div className="i2p-option">
              <label htmlFor="pageSize">Page size</label>
              <select
                id="pageSize"
                disabled={generating}
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter' | 'fit')}
              >
                <option value="a4">A4</option>
                <option value="letter">Letter</option>
                <option value="fit">Fit to image</option>
              </select>
            </div>
            <button
              className="i2p-generate"
              onClick={() => { void generate() }}
              disabled={generating}
            >
              {generating ? 'Generating...' : `Create PDF (${images.length} image${images.length !== 1 ? 's' : ''})`}
            </button>
          </div>
        </>
      )}
    </main>
  )
}
