type Rect = { x: number, y: number, w: number, h: number }

interface Props {
  label: string
  rect: Rect
  width: number
  height: number
  onChange: (rect: Rect) => void
}

export default function RectangleControls({ label, rect, width, height, onChange }: Props) {
  const fields = [
    ['x', 'Left', 0, width - rect.w], ['y', 'Top', 0, height - rect.h],
    ['w', 'Width', 1, width - rect.x], ['h', 'Height', 1, height - rect.y],
  ] as const
  return <details className="rect-controls">
    <summary>{label} (px)</summary>
    <div>{fields.map(([key, title, min, max]) =>
      <label key={key}>{title}
        <input type="number" min={min} max={max} value={rect[key]}
          onChange={event => {
            const value = Math.round(Number(event.target.value))
            onChange({ ...rect, [key]: Math.min(max, Math.max(min, value)) })
          }} />
      </label>)}</div>
  </details>
}
