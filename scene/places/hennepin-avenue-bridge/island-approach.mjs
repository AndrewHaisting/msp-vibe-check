import { walkingStrip } from './floors.mjs'
import * as T from 'three'
import { seedRandom } from '../../library/random.js'
import { V, cast, hardware } from '../../library/suspension/deck.mjs'
import { directions } from '../../geography/hennepin.js'

const flights = [
  [-37.65, 2.54],
  [-41.62, 4.02],
  [-43.14, 4.02],
  [-47.5, 5.62],
  [-50.7, 5.62],
  [-56.7, 7.45],
  [-58.1, 7.45],
  [-64.8, 10.04],
]
const steps = 22.65

function stair(make, parts, stone, rail, side) {
  const { box, beam } = parts
  const x = steps * side
  box(stone, side * 21.153, 4.25, -47.55, 0.542, 2.7, 1.44)
  for (let j = 1; j < flights.length; j++) {
    const [a, y] = flights[j - 1],
      [b, h] = flights[j]
    const n = Math.max(1, Math.round((h - y) / 0.166))
    const width = (a - b) / n
    if (a <= -47.5) make.floor([x - 1.464, b, x + 1.464, a], [h, h, y, y], { opening: true })
    for (let i = 0; i < n; i++) {
      const level = y + ((h - y) * (i + 1)) / n
      const edge = j => directions.map(d => V(x + d * 1.468, level, a - width * j))
      walkingStrip(make, [edge(i), edge(i + 1)])
      box(
        stone,
        x,
        level - 0.69,
        a - width * (i + 0.5),
        2.936,
        1.38,
        width + 0.015,
        i % 2 ? 0xfff9f0 : 0xdac9ad,
      )
    }
    for (const d of directions) {
      const px = x + 1.26 * d
      for (const r of [0.52, 1.02]) beam(rail, [px, y + r, a], [px, h + r, b], 0.058, true)
      beam(stone, [px, y, a], [px, h, b], 0.235)
      const m = Math.ceil((a - b) / 1.48)
      for (let i = 0; i < m; i++) {
        const z = a + ((b - a) * i) / m
        beam(rail, [px, y + ((h - y) * i) / m, z], [px, y + ((h - y) * i) / m + 1.02, z], 0.068, true)
      }
    }
  }
}

function paving(parts, stone) {
  const random = seedRandom(6162)
  const pavingStone = cast([
    [-0.118, 1, 1, 0.03],
    [0.092, 1, 1, 0.041],
    [0.117, 0.972, 0.958, 0.045],
  ])
  const slab = [
    { geometry: pavingStone, range: 72, variant: 'slab', reflect: false },
    { geometry: new T.BoxGeometry(1, .231, 1), variant: 'slab', reflect: false, cast: false },
  ]
  function bank(extent, z0, h0, run, slope, bearing) {
    const turn = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), bearing)
    const tilt = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.atan(slope))
    const q = turn.multiply(tilt)
    for (let d = 0; d < run;) {
      const depth = 0.47 + random() * 0.212
      const step = d + depth * 0.5
      for (let u = -extent + random() * 0.24; u < extent - 0.19;) {
        const w = Math.min(extent - u, 0.48 + random() * 0.69)
        const x = u + w * 0.5
        const y = h0 + step * slope + 0.008 + random() * 0.071
        const z = z0 - step - Math.tan(bearing) * x
        const tint = new T.Color(0xffeacb).multiplyScalar(0.51 + random() * 0.51)
        parts.place(
          slab,
          stone,
          V(x, y, z),
          V(w - 0.014, 0.88 + 0.22 * random(), depth * Math.hypot(1, slope) - 0.012),
          q,
          tint,
        )
        u += w
      }
      d += depth
    }
  }
  bank(24.8, 0.95, 0, 6.42, 0.285, 0.099)
  bank(21.31, -38.55, 2.41, 9.62, 0.309, 0)
}

function avenue(make, parts, m, stone, rail) {
  const { box, beam } = parts
  for (const side of directions) {
    const z = -31.78 + 3.88 * side
    box(stone, 0, 2.355, z, 46.3, 0.297, 0.27, 0xcec6bd)
    box(stone, 0, 2.335, z + 1.51 * side, 47.1, 0.399, 2.83, 0xddd6cc)
    stair(make, parts, stone, rail, side)
    for (let j = 0; j < 5; j++)
      box(m.dark, side * (5 + 5 * j), 2.412, z - side * 0.158, 0.516, 0.115, 0.155)
  }
  box(stone, 0, 5.3, -50.02, 42.73, 0.657, 4.53)
  box(stone, 0, 7.62, -54.18, 42.37, 4.51, 4.76)
  box(stone, 0, 8.263, -51.56, 42.95, 0.417, 0.87, 0xab9d89)
  for (let i = -6; i <= 6; i++) box(stone, 3.32 * i, 7, -51.58, 0.48, 3.19, 0.69, 0xae9e87)
  for (const y of [6.191, 6.71]) beam(rail, [-21.33, y, -48.116], [21.33, y, -48.116], 0.069, true)
  for (let i = -13; i <= 13; i++)
    beam(rail, [1.628 * i, 5.61, -48.116], [1.628 * i, 6.71, -48.116], 0.071, true)
}

function lighting({ details, lens, flare }, m) {
  const glow = new T.CylinderGeometry(0.185, 0.119, 0.398, 8)
  const rim = new T.CylinderGeometry(0.06, 0.261, 0.146, 8)
  const amber = new T.Color(0xffb462).multiplyScalar(0.147)
  for (const side of directions) {
    const x = 25.2 * side,
      z = -37.9
    details.beam(m.dark, [x, 2.19, z], [x, 6.51, z], 0.092, true)
    details.box(m.dark, x, 2.77, z, 0.237, 0.82, 0.237)
    details.place(glow, lens, V(x, 6.63, z), V(1, 1, 1), undefined, amber)
    details.place(rim, m.dark, V(x, 6.884, z), V(1, 1, 1))
    flare(x, 6.62, z, 3.92, 0xff9748, 2.13)
    const a = 12.5 * side
    details.box(m.dark, a, 8.56, -31, 1.68, 0.482, 0.69)
    details.box(lens, a, 8.29, -31, 1.393, 0.08, 0.421, 0xffc588)
    flare(a, 8.23, -31, 3.05, 0xffc677, 0.77)
  }
}

export function approach(context, m, stone, bulbs) {
  const parts = hardware(context)
  const rail = m.approach
  paving(parts, stone)
  avenue(context.make, parts, m, stone, rail)
  lighting(bulbs, m)
}
