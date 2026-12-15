import { useState } from 'react'
import Icon from './Icon'
import './ImageUpload.css'

type UploadProps = {
  compact?: boolean
  disabled?: boolean
} & (
  | { multiple: true, onFiles: (files: FileList) => void }
  | { multiple?: false, onFile: (file: File) => void }
)

export default function ImageUpload(props: UploadProps) {
  const [dragging, setDragging] = useState(false)
  const accept = (files: FileList | null) => {
    if (props.disabled || !files?.length) return
    if (props.multiple) props.onFiles(files)
    else props.onFile(files[0])
  }
  const label = props.multiple ? (props.compact ? 'Add images' : 'Choose images')
    : props.compact ? 'Replace image' : 'Choose image'

  return <label className={`image-upload${props.compact ? ' compact' : ''}${dragging ? ' dragging' : ''}`}
    onDragOver={event => { event.preventDefault(); setDragging(true) }}
    onDragLeave={() => setDragging(false)}
    onDrop={event => {
      event.preventDefault()
      setDragging(false)
      accept(event.dataTransfer.files)
    }}>
    <input type="file" accept="image/*" aria-label={label} disabled={props.disabled} multiple={props.multiple}
      onChange={event => { accept(event.target.files); event.target.value = '' }} />
    <Icon name="upload" size={props.compact ? 19 : 32} />
    <strong>{label}</strong>
    <span>{props.compact ? 'or drop here' : 'or drag and drop here'}</span>
    {!props.compact && <small>Files stay in your browser</small>}
  </label>
}
