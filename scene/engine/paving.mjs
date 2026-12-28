import { ASPHALT, BALLAST, CONCRETE, GRANITE, SOIL, TURF } from '../library/mason.js'

const codes = new Map([[ASPHALT, 0], [CONCRETE, 1], [GRANITE, 1], [TURF, 2], [SOIL, 3], [BALLAST, 3]])

export function sampleGround(parts, { coverage, floor }, surface) {
  if (!coverage) return
  const [x, z, u, v] = coverage
  const w = Math.min(25, Math.max(3, 1 + Math.ceil((u - x) / 10)))
  const h = Math.min(21, Math.max(3, 1 + Math.ceil((v - z) / 10)))
  const dx = (u - x) / (w - 1), dz = (v - z) / (h - 1)
  const height = new Float32Array(w * h).fill(-Infinity)
  const grid = new Uint8Array(w * h)
  let samples = 0
  for (const { position: p, index, spans } of parts) for (const span of spans) {
    const code = codes.get(span.kind)
    if (code == null || span.bounds[1] > floor + 4 || span.bounds[4] < floor - 6) continue
    const left = Math.max(0, Math.ceil((span.bounds[0] - x) / dx))
    const right = Math.min(w - 1, Math.floor((span.bounds[3] - x) / dx))
    const top = Math.max(0, Math.ceil((span.bounds[2] - z) / dz))
    const bottom = Math.min(h - 1, Math.floor((span.bounds[5] - z) / dz))
    if (left > right || top > bottom) continue
    for (let i = span.first; i < span.first + span.corners; i += 3) {
      const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2]
      const bx = p[b] - p[a], bz = p[b + 2] - p[a + 2]
      const cx = p[c] - p[a], cz = p[c + 2] - p[a + 2]
      const det = bx * cz - cx * bz
      if (Math.abs(det) < 1e-8) continue
      for (let row = top; row <= bottom; row++) for (let col = left; col <= right; col++) {
        const k = row * w + col
        const tx = x + col * dx - p[a], tz = z + row * dz - p[a + 2]
        const m = (tx * cz - tz * cx) / det, n = (tz * bx - tx * bz) / det
        if (m < -.0001 || n < -.0001 || m + n > 1.0001) continue
        const y = p[a + 1] * (1 - m - n) + m * p[b + 1] + n * p[c + 1]
        if (y < floor - 6 || y > floor + 4 || y < height[k]) continue
        if (!Number.isFinite(height[k])) samples++
        height[k] = y
        grid[k] = (Math.round((y - floor) * 5) + 32) * 4 + code
      }
    }
  }
  if (!surface && samples < grid.length / 4) return
  for (let i = 0; i < grid.length; i++) {
    if (surface) {
      const y = surface(x + (i % w) * dx, z + Math.floor(i / w) * dz)
      const level = Math.max(0, Math.min(63, Math.round((y - floor) * 5) + 32))
      grid[i] = level * 4 + (grid[i] & 3)
      continue
    }
    if (Number.isFinite(height[i])) continue
    let best = Infinity
    for (let j = 0; j < grid.length; j++) {
      if (!Number.isFinite(height[j])) continue
      const d = ((i % w - j % w) * dx) ** 2 + ((Math.floor(i / w) - Math.floor(j / w)) * dz) ** 2
      if (d < best) {
        grid[i] = grid[j]
        best = d
      }
    }
  }
  return [w, h, Buffer.from(grid).toString('base64')]
}

export function sampleGrade(height, { coverage, floor, extent, surround }, pitch = 4) {
  if (!coverage) throw Error('A ground surface needs rectangular coverage')
  const [x, z, w, h] = extent ?? []
  const [left, top, right, bottom] = surround ?? (extent ? [x, z, x + w, z + h] : coverage)
  if (left > coverage[0] || top > coverage[1] || right < coverage[2] || bottom < coverage[3])
    throw Error('Ground coverage lies outside the surveyed extent')
  const cols = Math.ceil((right - left) / pitch) + 1
  const rows = Math.ceil((bottom - top) / pitch) + 1
  const grid = new Int16Array(cols * rows)
  for (let j = 0; j < rows; j++) {
    const z = top + j * (bottom - top) / (rows - 1)
    let prev = 0
    for (let i = 0; i < cols; i++) {
      const x = left + i * (right - left) / (cols - 1)
      const cm = Math.round((height(x, z) - floor) * 100)
      if (!Number.isInteger(cm) || Math.abs(cm - prev) > 32767) throw Error('Invalid ground elevation')
      grid[j * cols + i] = cm - prev
      prev = cm
    }
  }
  return [cols, rows, Buffer.from(grid.buffer).toString('base64')]
}
