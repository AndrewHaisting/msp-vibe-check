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
    '2,0 0,2 0,18 2,20 12,20 14,18 14,14 9.6,13.6 9.6,16 4.4,16 4.4,4 9.6,4 9.6,7.4 7,7.4 7,11 14,11 14,2 12,0',
  ],
  R: [
    '0,0 1,1 1,19 0,20 12,20 14,18 14,10 11,8 14.1,1 15.3,0 9.1,0 9.8,1 7,7.7 5.3,7.7 5.3,1 6.3,0',
    '5.3,11.6 9.6,11.6 9.6,16 5.3,16',
  ],
  A: [
    '0,0 1.2,1 5.6,19 4.8,20 12.7,20 11.9,19 16.1,1 17.3,0 10.4,0 11.3,1 10.7,4 6.5,4 5.8,1 6.7,0',
    '7,7.7 10.1,7.7 8.6,15.3',
  ],
  I: ['0,0 1.1,1 1.1,19 0,20 7.1,20 6,19 6,1 7.1,0'],
  N: [
    '0,0 1,1 1,19 0,20 5.5,20 10.4,9.3 10.4,19 9.4,20 15.4,20 14.4,19 14.4,1 15.4,0 10.1,0 5,10.8 5,1 6,0',
  ],
  B: [
    '0,0 1,1 1,19 0,20 12,20 14,18 14,11.5 12.5,10.1 14.3,8.5 14.3,2.2 12,0',
    '5.4,12 9.6,12 9.6,16 5.4,16',
    '5.4,4 9.8,4 9.8,8.1 5.4,8.1',
  ],
  E: [
    '0,0 1,1 1,19 0,20 13.7,20 13.7,14.8 12.5,16 5.5,16 5.5,12 10.4,12 11.6,13 11.6,7 10.4,8 5.5,8 5.5,4 12.6,4 14,5.5 14,0',
  ],
  L: ['0,0 1,1 1,19 0,20 6.7,20 5.5,19 5.5,4 11.8,4 13.1,5.4 13.1,0'],
  T: ['3.2,0 4.4,1 4.4,16 1.2,16 0,14.6 0,20 13.6,20 13.6,14.6 12.4,16 9.2,16 9.2,1 10.4,0'],
  M: ['0,0 0,20 3.8,20 9,6.3 14.2,20 18,20 18,0 14.6,0 14.6,11.5 10.2,0 7.8,0 3.4,11.5 3.4,0'],
}

export const copy = [
  { text: 'GRAIN BELT', center: 0.83, width: 15.2, height: 2.16, tracking: 3.3 },
  { text: 'BEER', center: -1.95, width: 6.15, height: 1.58, tracking: 4.0 },
]

// Rasterize the outlines at socket spacing. The same paths drive the enamel,
// its keyline, the holes for the bulbs and local light on the surrounding face.
function glyph(char) {
  if (char === ' ') return { width: 6 }
  if (!alphabet[char]) throw new Error('Use A–Z and spaces on the sign. Missing glyph ' + char)
  const paths = alphabet[char].map((path) => path.split(' ').map((p) => p.split(',').map(Number)))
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

function layout({ text, center, width, height, tracking }, shapes, bulbs) {
  const letters = [...text.toUpperCase()].map(glyph)
  const sx = width / (letters.reduce((s, g) => s + g.width + tracking, 0) - tracking)
  const sy = height / 20
  let left = -width / 2
  for (const g of letters) {
    if (g.paths) {
      const paths = g.paths.map((points) =>
        points.map(([x, y]) => new T.Vector2(left + x * sx, center + (y - 10) * sy)),
      )
      const shape = new T.Shape(paths[0])
      shape.holes = paths.slice(1).map((points) => new T.Path(points))
      shapes.push(shape)
      if (bulbs) {
        const cols = Math.round(g.width / 1.26)
        for (let j = 0; j < 16; j++) {
          for (let i = 0; i < cols; i++) {
            const x = ((i + 0.5) * g.width) / cols,
              y = (j + 0.5) * 1.25
            if (contains(g.paths, x, y, 0.36)) bulbs.push([left + x * sx, center + (y - 10) * sy])
          }
        }
      }
    }
    left += (g.width + tracking) * sx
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
  const monogram = []
  layout({ text: 'M', center: 3.33, width: 1.06, height: 1.18, tracking: 0 }, monogram)
  const seal = signFinish(0x24241f, { roughness: 0.35 })
  mesh(
    group,
    new T.CylinderGeometry(0.78, 0.8, 0.062, 56).rotateX(Math.PI / 2),
    ivory,
    0,
    3.33,
    depth + 0.049,
  )
  mesh(
    group,
    new T.ExtrudeGeometry(monogram, { depth: 0.022, bevelEnabled: false }),
    seal,
    0,
    0,
    depth + 0.085,
  )
  return (night) => {
    ivory.emissive.set(night ? 0xff9e5e : 0).multiplyScalar(0.83)
    glass.emissive.set(night ? 0xffeac8 : 0).multiplyScalar(5)
  }
}
