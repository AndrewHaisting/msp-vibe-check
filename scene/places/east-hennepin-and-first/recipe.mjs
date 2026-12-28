import { MathUtils } from 'three'
import { eastChannel, island as road } from '../../geography/hennepin-approaches.js'
import { carriageway } from '../../library/carriageway.mjs'
import { fixtures } from '../../library/fixtures.mjs'
import { lampGlass } from '../../library/lamp-glass.mjs'
import { definePlace } from '../define.mjs'

const { lerp } = MathUtils
const building = 'scene/library/building.js'
const iron = 'scene/assets/rusty_metal_02_diff.webp'
const street = { shader: 'scene/library/avenue.js', reflect: 'scaled' }
const concrete = { shader: building, texture: 'Concrete' }
const heads = [
  [58.05, 19.94, -79.4, 60.14, 9.12],
  [62.23, 19.94, -79.4, 60.14, 9.12],
  [78.74, 20.57, -100.3, 81, 7.77],
  [41.78, 20.12, -128, 39.58, 7.8],
  [65.02, 20.08, -124.91, 62.78, 7.85],
  [55.74, 20.4, -139.45, 57.81, 7.9],
  [82.47, 19.79, -146.6, 84.07, 7.61],
  [68.28, 19.91, -170.67, 66.24, 7.97],
  [35.8, 20.68, -181.4, 33.62, 8.47],
]

function streets(context) {
  const pave = carriageway(context, [...heads, [57.03, 20.87, -43.79], [63.98, 20.87, -43.79]])
  const parts = fixtures(context, street)
  const stone = { ...concrete, surface: 'stoneTrim' }
  const rail = { surface: 'paintedRail', texture: iron }
  const channel = { walkOnly: true, clip: eastChannel }
  const innerWalk = { walkOnly: true }
  function ribbon(col, l, r, y0, y1, from, to, tint, support) {
    const path = [], indices = []
    for (let i = from; i <= to; i++) {
      const x = road[i][col], y = road[i][col + 1], z = road[i][0]
      const k = path.length, side = col === 1 ? -1 : 1
      path.push([x + l, y + y0, z, l * side], [x + r, y + y1, z, r * side])
      if (i > from) indices.push(k - 2, k - 1, k + 1, k - 2, k + 1, k)
    }
    pave(path, indices, tint)
    if (support) {
      const rows = []
      for (let i = 0; i < path.length; i += 2) rows.push([path[i].slice(0, 3), path[i + 1].slice(0, 3)])
      if (support.clip) {
        while (rows.length > 1 && rows[1][0][2] > support.clip[3]) rows.shift()
        while (rows.length > 1 && rows.at(-2)[0][2] < support.clip[1]) rows.pop()
      }
      context.make.deck(rows, support)
    }
  }
  for (const [col, side] of [
    [1, -1],
    [3, 1],
  ]) {
    ribbon(col, -6.9, 6.9, 0, 0, 0, 16, 0xb2b5b8, channel)
    for (const d of [-1, 1]) {
      const edge = d * 6.9
      const outer = d === side
      const width = outer ? 4.52 : 1.96
      ribbon(col, edge, edge, -0.27, 0.195, 0, 14, 0xc2bba8)
      ribbon(col, edge, edge + width * d, 0.195, 0.195, 0, 14, 0xf4eddd, outer ? channel : innerWalk)
      ribbon(col, edge + width * d, edge + width * d, 0.195, -4.62, 0, 10, 0x877f72)
      ribbon(col, edge + width * d, edge + width * d, 0.195, -1.02, 10, 14, 0x8d8882)
      ribbon(col, edge + width * d, edge + width * d, 0.193, 1.02, 10, 14, 0xaca795)
      const margin = outer ? 1.249 : 0.696
      ribbon(
        col,
        edge - margin * d,
        edge - (margin + 0.104) * d,
        0.014,
        0.014,
        0,
        16,
        outer ? 0xfefce4 : 0xf7c77f,
      )
    }
    for (let i = 0; i < road.length - 1; i++) {
      const a = road[i],
        b = road[i + 1]
      const point = (d, h, t) => [
        lerp(a[col], b[col], t) + d,
        lerp(a[col + 1], b[col + 1], t) + h,
        lerp(a[0], b[0], t),
      ]
      if (i < 6) {
        const barrier = [6.673, 6.75, 6.79, 7.22, 7.24, 7.33, 7.41]
        parts.beam(
          stone,
          point(-side * barrier[i], 0.451, 0),
          point(-side * barrier[i + 1], 0.451, 1),
          0.578,
        )
      }
      if (i < 3 || (i >= 10 && i < 14)) {
        const at = side * 11.29
        for (const h of [0.38, 1.18]) parts.beam(rail, point(at, h, 0), point(at, h, 1), 0.098, true)
        const count = Math.ceil((a[0] - b[0]) / 1.25)
        for (let n = 0; n < count; n++)
          parts.beam(rail, point(at, 0.19, n / count), point(at, 1.19, n / count), 0.084)
      }
      if (i >= 10 && i < 14) {
        parts.beam(stone, point(0, -0.538, 0), point(0, -0.538, 1), 1.061)
        ribbon(col, -8.76, 8.76, -0.964, -0.964, i, i + 1, 0x535659)
        if (i > 10) parts.box(stone, a[col], a[col + 1] - 6.5, a[0], 11.7, 11.37, 1.35)
      }
      if (i < 14) {
        const count = Math.max(1, Math.round((a[0] - b[0]) / 9.14))
        for (let n = 0; n < count; n++) {
          const t = (n + 0.44) / count
          for (const lane of [-2.42, 1.2])
            parts.beam(
              stone,
              point(lane * side, -0.027, t),
              point(lane * side, -0.027, t + 0.31 / count),
              0.099,
            )
        }
      }
    }
  }
}

function furniture(context) {
  const { box, beam } = fixtures(context, street)
  const { flare } = lampGlass(context)
  const poles = 'roadPole'
  const plate = {
    surface: 'lampPlate', reflect: true, distant: [255, 197, 136, 145],
    shader: 'scene/library/lamp-light.js', texture: 'Tinted globe',
  }
  const mortar = { ...concrete, surface: 'mortarBand' }
  const steel = { surface: 'girderSteel', texture: iron }
  const dark = { shader: building, surface: 'roofVent' }
  let previousHeel
  for (const [x, y, z, heel, base] of heads) {
    if (heel !== previousHeel) beam(poles, [heel, base - 1.23, z], [heel, y - 0.92, z], 0.224, true)
    previousHeel = heel
    const joint = [lerp(heel, x, 0.46), y - 0.238, z]
    beam(poles, [heel, y - 1.55, z], joint, 0.127, true)
    beam(poles, joint, [x, y - 0.06, z], 0.11, true)
    box(poles, x, y - 0.061, z, 0.894, 0.155, 0.437)
    box(plate, x, y - 0.177, z, 0.667, 0.091, 0.329, 0xffc588)
    flare(x, y - 0.206, z, 3.6, 0xffaf6f, 1.85)
  }
  for (const [x, y, z, canopy] of [
    [41.2, 8.7, -106.7, false],
    [84.2, 8.16, -158.8, true],
  ]) {
    beam(poles, [x, y - 0.36, z], [x, y + 2.94, z], 0.09, true)
    box(mortar, x, y + 2.564, z, 0.51, 0.731, 0.091, 0xeef4fc)
    box(steel, x, y + 2.695, z + 0.044, 0.493, 0.465, 0.017, 0x387ec0)
    box(dark, x, y + 0.398, z + 1.33, 0.64, 0.96, 0.64)
    if (canopy) {
      const cx = x - 0.57
      box('busGlass', cx, y + 1.17, z - 2.4, 1.6, 2.52, 4.22)
      box(dark, cx, y + 2.51, z - 2.4, 1.822, 0.201, 4.54)
      for (const dz of [-4.5, -2.4, -0.3]) box(poles, cx - 0.8, y + 1.2, z + dz, 0.083, 2.41, 0.078)
    }
  }
}

export const site = definePlace({
  id: 'east-hennepin-and-first', origin: [60, -192], floor: 8.5,
}, { skin: [streets, furniture] })
