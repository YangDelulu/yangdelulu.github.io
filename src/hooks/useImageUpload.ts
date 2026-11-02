import { useCallback, useEffect, useRef, useState } from 'react'

interface Upload {
  image: HTMLImageElement
  url: string
}

function release(upload: Upload | null) {
  if (!upload) return
  upload.image.onload = null
  upload.image.onerror = null
  URL.revokeObjectURL(upload.url)
}

export function useImageUpload(onLoad: (image: HTMLImageElement, file: File) => void) {
  const [error, setError] = useState('')
  const current = useRef<Upload | null>(null)
  const pending = useRef<Upload | null>(null)

  const clearImage = useCallback(() => {
    release(pending.current)
    release(current.current)
    pending.current = null
    current.current = null
  }, [])

  useEffect(() => clearImage, [clearImage])

  const loadImage = useCallback((file: File) => {
    setError('')
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.')
      return
    }
    release(pending.current)
    const image = new Image()
    const upload = { image, url: URL.createObjectURL(file) }
    pending.current = upload
    image.onload = () => {
      try {
        onLoad(image, file)
        release(current.current)
        current.current = upload
      } catch {
        release(upload)
        setError('This image could not be opened. Try a smaller PNG or JPEG.')
      }
      pending.current = null
      image.onload = null
      image.onerror = null
    }
    image.onerror = () => {
      release(upload)
      pending.current = null
      setError('This image could not be opened. Try a PNG or JPEG.')
    }
    image.src = upload.url
  }, [onLoad])

  return { loadImage, clearImage, error, setError }
}
