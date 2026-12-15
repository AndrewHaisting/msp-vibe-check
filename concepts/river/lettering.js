import * as T from 'three'
import { mesh, V } from './model.js'
import { signFinish } from './enamel.js'

// Original block alphabet drawn on a 14 × 20 shop grid. X grows right and Y up.
// Contours after the first punch out the counters. No platform font dependency.
const alphabet = {
  C: ['2,0 0,2 0,18 2,20 12,20 14,18 14,13 9.6,13 9.6,16 4.4,16 4.4,4 9.6,4 9.6,7 14,7 14,2 12,0'],
  D: ['0,0 1,1 1,19 0,20 11,20 15,16 15,4 11,0', '5.5,4 9,4 10.5,5.5 10.5,14.5 9,16 5.5,16'],
  F: [
    '0,0 1,1 1,19 0,20 13.7,20 13.7,14.8 12.5,16 5.5,16 5.5,11.9 10.5,11.9 11.7,13 11.7,7 10.5,8 5.5,8 5.5,1 6.6,0',
  ],
  H: [
    '0,0 1,1 1,19 0,20 6.5,20 5.5,19 5.5,12 10,12 10,19 9,20 15.5,20 14.5,19 14.5,1 15.5,0 9,0 10,1 10,8 5.5,8 5.5,1 6.5,0',
  ],
  J: ['2,0 0,2 0,7 4.5,7 4.5,4 8,4 8,16 5,16 5,20 13.5,20 12.5,19 12.5,2 10.5,0'],
  K: [
    '0,0 1,1 1,19 0,20 6.5,20 5.5,19 5.5,12 10,19 9.5,20 16,20 9,10.4 16.5,0 10,0 10.5,1 5.5,8 5.5,1 6.5,0',
  ],
  O: ['2,0 0,2 0,18 2,20 12,20 14,18 14,2 12,0', '4.5,4 9.5,4 9.5,16 4.5,16'],
  P: ['0,0 1,1 1,19 0,20 12,20 14,18 14,9 12,7 5.5,7 5.5,1 6.5,0', '5.5,11 9.6,11 9.6,16 5.5,16'],
  Q: ['2,0 0,2 0,18 2,20 12,20 14,18 14,2 16,-2 11,-2 10,0', '4.5,4 7.8,4 6,7.4 9.5,7.4 9.5,16 4.5,16'],
  S: [
    '2,0 0,2 0,6 4.4,6 4.4,4 9.6,4 9.6,8 2,8 0,10 0,18 2,20 12,20 14,18 14,14 9.6,14 9.6,16 4.4,16 4.4,12 12,12 14,10 14,2 12,0',
  ],
  U: ['3,0 1,2 1,19 0,20 6.5,20 5.5,19 5.5,4 10,4 10,19 9,20 15.5,20 14.5,19 14.5,2 12.5,0'],
  V: ['0,20 6.3,20 5.5,19 8.2,6.1 10.9,19 10,20 16.4,20 15,19 10.8,0 5.4,0 1.3,19'],
  W: [
    '0,20 6.2,20 5.2,19 6.5,7.4 9.5,20 12.5,20 15.3,7.4 16.9,19 15.9,20 22,20 21,19 18,0 13,0 11,10 9,0 4,0 1,19',
  ],
  X: [
    '0,0 5.6,10 0,20 6.5,20 6,19 8.3,14 10.7,19 10.2,20 16.6,20 11,10 16.6,0 10.1,0 10.6,1 8.3,6 6,1 6.5,0',
  ],
  Y: ['0,20 6,20 5.7,19 8.2,13 10.8,19 10.5,20 16.4,20 10.5,9 10.5,1 11.5,0 5,0 6,1 6,9'],
  Z: ['0,0 0,4 8.4,16 1,16 0,15 0,20 14,20 14,16 5.6,4 13,4 14,5 14,0'],
  G: [
    '2.6,0 0,2.6 0,18 2,20 11.9,20 14,18 14,15.6 9.7,13.9 9.7,16.35 4.3,16.35 4.3,3.8 9.55,3.8 9.55,7.7 7.2,7.7 9,11.4 15,11.4 14,10.3 14,2.6 11.4,0',
  ],
  R: [
    '0,0 1.3,1.1 1.3,18.9 0,20 12.2,20 14.4,18 14.4,9.7 11.6,7.4 14.9,1.1 16.4,0 9,0 10,1.1 7,7.25 5.55,7.25 5.55,1.1 6.7,0',
    '5.55,11.05 10.15,11.05 10.15,16.2 5.55,16.2',
  ],
  A: [
    '0,0 1.5,1.1 6.2,18.9 5.3,20 12.8,20 11.9,18.9 16.3,1.1 17.7,0 10.75,0 11.65,1.1 11.05,3.7 6.4,3.7 5.75,1.1 6.65,0',
    '7.35,7.8 10.25,7.8 8.83,12.75',
  ],
  I: ['0,0 1.35,1.05 1.35,18.95 0,20 6.9,20 5.55,18.95 5.55,1.05 6.9,0'],
  N: [
    '0,0 1.25,1.05 1.25,18.95 0,20 5.8,20 10.8,10.3 10.8,18.95 9.55,20 16.2,20 14.95,18.95 14.95,1.05 16.2,0 10,0 5.25,9.95 5.25,1.05 6.45,0',
  ],
  B: [
    '0,0 1.25,1.05 1.25,18.95 0,20 12.6,20 15,17.6 15,11.2 14.05,10 15,8.9 15,2.3 12.6,0',
    '5.5,11.92 10.55,11.92 10.55,16.12 5.5,16.12',
    '5.5,3.86 10.55,3.86 10.55,8.08 5.5,8.08',
  ],
  E: [
    '0,0 1.25,1.05 1.25,18.95 0,20 13.75,20 13.75,14.7 12.3,16.1 5.45,16.1 5.45,12 11.1,12 12.45,13.15 12.45,6.9 11.1,8.1 5.45,8.1 5.45,3.7 12.35,3.7 13.75,5.2 13.75,0',
  ],
  L: ['0,0 1.4,1.1 1.4,18.9 0,20 6.9,20 5.6,18.9 5.6,3.75 11.95,3.75 13.35,5.15 13.35,0'],
  T: ['3.5,0 4.8,1.1 4.8,16.1 1.4,16.1 0,14.8 0,20 13.9,20 13.9,14.8 12.5,16.1 9.1,16.1 9.1,1.1 10.4,0'],
  M: ['0,0 0,20 3.8,20 9,6.3 14.2,20 18,20 18,0 14.6,0 14.6,11.5 10.2,0 7.8,0 3.4,11.5 3.4,0'],
}

export const copy = [
  {
    text: 'GRAIN BELT',
    center: 0.85,
    offset: 0.21,
    width: 15.5,
    height: 2.15,
    tracking: 3.1,
    rows: 17,
    pitch: 0.136,
  },
  {
    text: 'BEER',
    center: -1.896,
    width: 6.2,
    height: 1.585,
    tracking: 6.05,
    rows: 15,
    phase: 1,
    pitch: 0.18,
  },
]

// Clear the feet of adjacent serifs. L and T can share a column.
const pairs = {
  GR: 0.62,
  RA: -1.8,
  AI: -1.45,
  IN: 0.59,
  BE: 0.78,
  EL: 0.8,
  EE: 0.26,
  ER: 0.49,
  LT: -3.81,
}

// The smaller R has a higher crossbar and a shorter counter.
const smallR = [
  '0,0 1.2,1.1 1.2,18.9 0,20 12.1,20 14.55,17.7 14.55,10.3 12,8.05 15.1,1.05 16.4,0 10.4,0 7.1,8.02 5.55,8.02 5.55,1.05 6.85,0',
  '5.55,12.28 10.18,12.28 10.18,15.9 5.55,15.9',
]

function glyph(char, height) {
  if (char === ' ') return { width: 6 }
  if (!alphabet[char]) throw new Error('Use A–Z and spaces on the sign. Missing glyph ' + char)
  const paths = (char === 'R' && height < 1.8 ? smallR : alphabet[char]).map((path) =>
    path.split(' ').map((p) => p.split(',').map(Number)),
  )
  return { paths, width: Math.max(...paths[0].map((p) => p[0])) }
}

function contains(paths, x, y, margin) {
  let inside = false
  for (const points of paths) {
    let [a, b] = points.at(-1)
    for (const [u, v] of points) {
      if (v > y !== b > y && x < ((a - u) * (y - v)) / (b - v) + u) inside = !inside
      const dx = u - a,
        dy = v - b
      const t = T.MathUtils.clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy), 0, 1)
      if ((x - a - dx * t) ** 2 + (y - b - dy * t) ** 2 < margin * margin) return false
      a = u
      b = v
    }
  }
  return inside
}

// Uppercase stem centers and distances between two parallel stems,
// in the same units as the outlines. Round to a whole number of intervals.
const stems = { G: [2.15, 9.63], R: [3.43, 9.12], B: [3.38, 9.4], E: [3.5], L: [3.5], N: [3.25, 9.63] }
function layout(
  { text, center, offset = 0, phase = 0, width, height, tracking, rows = 17, pitch = 0.146 },
  shapes,
  bulbs,
) {
  const line = text.toUpperCase()
  const letters = [...line].map((c) => glyph(c, height))
  const gap = (i) => (i === letters.length - 1 ? 0 : tracking + (pairs[line.slice(i, i + 2)] || 0))
  const sx = width / letters.reduce((s, g, i) => s + g.width + gap(i), 0)
  const sy = height / 20
  const margin = 0.034 / Math.min(sx, sy)
  let left = offset - width / 2
  for (const [k, g] of letters.entries()) {
    if (g.paths) {
      const paths = g.paths.map((points) =>
        points.map(([x, y]) => new T.Vector2(left + x * sx, center + (y - 10) * sy)),
      )
      const shape = new T.Shape(paths[0])
      shape.holes = paths.slice(1).map((points) => new T.Path(points))
      shapes.push(shape)
      // Start the grid on the stem to keep every other row centered.
      const [mid, span] = stems[line[k]] ?? [g.width / 2]
      const step =
        span && height >= 1.8 ? span / Math.max(1, Math.round((span * sx) / pitch)) : pitch / sx
      for (let j = 0; j < rows; j++) {
        const y = 0.48 + (j * 19.04) / (rows - 1)
        const start = mid + (((j + phase) % 2) * 0.5 - Math.ceil(mid / step)) * step
        for (let x = start; x < g.width; x += step) {
          if (contains(g.paths, x, y, margin)) bulbs.push([left + x * sx, center + (y - 10) * sy])
        }
      }
    }
    left += (g.width + gap(k)) * sx
  }
}

export function lettering(group, rig, halo, depth) {
  const shapes = [],
    bulbs = []
  for (const row of copy) layout(row, shapes, bulbs)
  // Shallow black returns make much of the definition in the unlit letters.
  const returns = signFinish(0x301e16, { metalness: 0.22, roughness: 0.6 })
  const ivory = signFinish(0xfff3d7, { roughness: 0.44, metalness: 0.08 })
  const base = new T.ExtrudeGeometry(shapes, {
    depth: 0.05,
    bevelThickness: 0.017,
    bevelSize: 0.046,
    bevelSegments: 1,
  })
  mesh(group, base, returns, 0, 0, depth)
  const faces = new T.ExtrudeGeometry(shapes, {
    depth: 0.021,
    bevelThickness: 0.006,
    bevelSize: 0.008,
    bevelSegments: 1,
  })
  mesh(group, faces, ivory, 0, 0, depth + 0.069)
  const collar = new T.CylinderGeometry(0.039, 0.044, 0.045, 7)
  collar.rotateX(Math.PI / 2)
  const brass = signFinish(0x77543a, { roughness: 0.57, metalness: 0.41 })
  const glass = signFinish(0xf8f1dc, { roughness: 0.24, metalness: 0.12 })
  const dome = new T.IcosahedronGeometry(0.029, 0)
  const one = V(1, 1, 1),
    oval = V(1, 1, 1.42)
  bulbs.forEach(([x, y], i) => {
    rig.place(collar, brass, V(x, y, depth + 0.104), one)
    rig.place(
      dome,
      glass,
      V(x, y, depth + 0.14),
      oval,
      undefined,
      new T.Color().setScalar(0.78 + 0.22 * Math.sin(1.71 * i) ** 2),
    )
    halo.dot(x, y, 0.22, '255,151,58', 0.28)
  })
  return {
    // Allow for both socket radii when routing the red contour past a letter.
    canMount(x, y) {
      return !bulbs.some(([u, v]) => (x - u) ** 2 + (y - v) ** 2 < 0.074 ** 2)
    },
    setNight(night) {
      ivory.emissive.set(night ? 0xff9e5e : 0).multiplyScalar(0.83)
      glass.emissive.set(night ? 0xffeac8 : 0).multiplyScalar(5)
    },
  }
}
