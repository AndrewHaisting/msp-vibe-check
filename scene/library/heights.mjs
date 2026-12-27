export function bilinear(heights, columns, rows) {
  return (u, v) => {
    const x = Math.max(0, Math.min(columns - 1, u))
    const z = Math.max(0, Math.min(rows - 1, v))
    const i = Math.min(columns - 2, Math.floor(x)), j = Math.min(rows - 2, Math.floor(z))
    const a = x - i, b = z - j, k = j * columns + i
    return (heights[k] * (1 - a) + heights[k + 1] * a) * (1 - b) +
      (heights[k + columns] * (1 - a) + heights[k + columns + 1] * a) * b
  }
}

export function heightField({ left, top, step, columns, rows, datum, unit, deltas }) {
  if (deltas.length !== columns * rows || columns < 2 || rows < 2 || step <= 0) throw Error('Invalid height data')
  const bounds = { left, top, step, columns, rows, right: left + step * (columns - 1), bottom: top + step * (rows - 1) }
  const heights = new Float32Array(deltas.length)
  for (let row = 0; row < rows; row++) {
    let sum = 0
    for (let i = row * columns; i < (row + 1) * columns; i++) {
      sum += deltas[i]
      heights[i] = datum + sum * unit
    }
  }

  const sample = bilinear(heights, columns, rows)
  return { bounds, at: (x, z) => sample((x - left) / step, (z - top) / step) }
}
