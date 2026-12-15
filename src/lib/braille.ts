// Six-dot cells use bits 0–2 down the left and 3–5 down the right.
export function brailleText(image: ImageData, brightness: number, invert: boolean, dither: boolean) {
  const { data, width, height } = image
  const columns = width / 2
  const cells = new Uint8Array(columns * (height / 3))
  const errors = new Float32Array(width * height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const offset = i * 4
      const alpha = data[offset + 3] / 255
      if (!alpha) continue
      const gray = .2126 * data[offset] + .7152 * data[offset + 1] + .0722 * data[offset + 2]
      const tone = Math.max(0, Math.min(255, (invert ? 255 - gray : gray) + brightness * 2.55))
      const value = alpha * tone + errors[i]
      const dot = value >= 127.5
      if (dot) cells[Math.floor(y / 3) * columns + Math.floor(x / 2)] |= 1 << (3 * (x % 2) + y % 3)
      if (!dither) continue

      // Floyd–Steinberg diffusion, without wrapping errors across image edges.
      const error = (value - (dot ? 255 : 0)) / 16
      if (x + 1 < width) errors[i + 1] += 7 * error
      if (y + 1 < height) {
        if (x > 0) errors[i + width - 1] += 3 * error
        errors[i + width] += 5 * error
        if (x + 1 < width) errors[i + width + 1] += error
      }
    }
  }

  const lines = []
  for (let start = 0; start < cells.length; start += columns) {
    let line = ''
    for (let j = 0; j < columns; j++) line += String.fromCharCode(0x2800 + cells[start + j])
    lines.push(line)
  }
  return lines.join('\n')
}
