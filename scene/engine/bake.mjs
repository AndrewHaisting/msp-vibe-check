import { GLOW, WINDOW, STAINLESS } from '../library/mason.js'
import { layerBytes, probeRows, probeSize } from '../library/probe.js'

const side = probeSize * 2
const pixels = side * side
const axes = [[2, 1], [0, 2], [0, 1]]

function drawFace(parts, room, face, out) {
  const axis = face >> 1, sign = face % 2 ? -1 : 1
  const [u, v] = axes[axis]
  const span = [0, 1, 2].map(i => room[i + 3] - room[i])
  const start = room[axis + (face % 2) * 3]
  const inset = Math.min(span[axis] * .4, axis === 1 ? 4 : 1.6)
  const depth = new Float32Array(pixels).fill(-1)
  const color = new Uint32Array(pixels).fill(0xffeeeeee)
  const screen = new Float32Array(9)
  for (const { position, index, bytes, spans, surface } of parts) {
    if (surface === 'paint' || surface === 'foliage') continue
    for (const { first, corners, bounds, kind } of spans) {
      if (kind === STAINLESS || bounds[u] >= room[u + 3] || bounds[u + 3] <= room[u] ||
          bounds[v] >= room[v + 3] || bounds[v + 3] <= room[v]) continue
      const a = (bounds[axis] - start) * sign, b = (bounds[axis + 3] - start) * sign
      if (Math.max(a, b) < -.4 || Math.min(a, b) > inset) continue
      for (let i = first; i < first + corners; i += 3) {
        const t = index[i] * 12 + 4
        const alpha = kind === WINDOW ? 255 : kind === GLOW ? 128 : 0
        const tone = bytes[t] | bytes[t + 1] << 8 | bytes[t + 2] << 16 | alpha << 24
        for (let j = 0; j < 3; j++) {
          const k = index[i + j] * 3
          screen[j * 3] = (position[k + u] - room[u]) * side / span[u]
          screen[j * 3 + 1] = (position[k + v] - room[v]) * side / span[v]
          screen[j * 3 + 2] = (position[k + axis] - start) * sign
        }
        fill(screen, tone, inset, depth, color)
      }
    }
  }
  const bytes = new Uint8Array(color.buffer)
  const stride = probeSize * 4, height = side / probeRows
  const area = new Uint8Array(probeRows * stride)
  for (let y = 0; y < probeRows; y++) for (let x = 0; x < stride; x++) {
    const start = y * height * stride * 2 + x * 2 - x % 4
    let sum = 0
    for (let row = 0; row < height; row++) {
      const k = start + row * stride * 2
      sum += bytes[k] + bytes[k + 4]
    }
    area[y * stride + x] = Math.round(sum / (height * 2))
  }
  const weights = axis === 1 ? [4, 8, 16, 8, 4] : [1, 4, 8, 12, 14, 12, 8, 4, 1]
  const total = weights.reduce((a, b) => a + b)
  for (let y = 0; y < probeRows; y++) for (let x = 0; x < stride; x++) {
    let value = 0
    for (let i = 0; i < weights.length; i++) {
      const row = Math.min(probeRows - 1, Math.max(0, y + i - (weights.length >> 1)))
      value += weights[i] * area[row * stride + x]
    }
    out[(face * probeRows + y) * stride + x] = Math.min(255, 4 * Math.round(value / (4 * total)))
  }
}

function fill(points, tone, inset, depth, color) {
  const [x, y, z, u, v, w, a, b, c] = points
  const area = (u - x) * (b - y) - (v - y) * (a - x)
  if (Math.abs(area) < .0001) return
  const left = Math.max(0, Math.floor(Math.min(x, u, a)))
  const right = Math.min(side, Math.ceil(Math.max(x, u, a)))
  const top = Math.max(0, Math.floor(Math.min(y, v, b)))
  const bottom = Math.min(side, Math.ceil(Math.max(y, v, b)))
  for (let row = top; row < bottom; row++) for (let column = left; column < right; column++) {
    const dx = column + .5 - x, dy = row + .5 - y
    const t = (dx * (b - y) - dy * (a - x)) / area
    const s = ((u - x) * dy - (v - y) * dx) / area
    if (t < -1e-6 || s < -1e-6 || t + s > 1.000001) continue
    const i = row * side + column, d = z + t * (w - z) + s * (c - z)
    if (d < -.4 || d < depth[i] || d > inset) continue
    depth[i] = d
    color[i] = tone
  }
}

export function bake(parts, rooms) {
  const layers = []
  for (const bounds of rooms) {
    if (bounds.length !== 6 || !bounds.every(Number.isFinite) || !bounds.slice(0, 3).every((v, i) => bounds[3 + i] > v))
      throw Error('Expected positive reflection bounds')
    const layer = new Uint8Array(layerBytes)
    for (let i = 0; i < 6; i++) drawFace(parts, bounds, i, layer)
    layers.push(layer)
  }
  return layers
}
