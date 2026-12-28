import {
  walkDown,
  walkUp,
  tenthEast,
  tenthWest,
  tenthPath,
  tenthFrame,
  median,
  track,
  trackCenter,
} from '../geography/tenth.js'
import { surfacing } from '../trails/deck.js'
import { deckFloor } from '../geography/floors.js'
import { stencil, trackMark } from '../library/lanes.js'
import { trim } from '../library/craft.js'
import { markStrip } from '../geography/lines.js'
import { toSun } from '../environment/sky.js'
import { sides } from '../library/spans.js'

const outer = 10.491,
  edge = 10.185
const sand = 0xbcae99,
  coping = 0xd7cbb6,
  bronze = 0x383e3a,
  green = 0x3c5049
function standard(site, fine, p, s) {
  const u = s * edge
  const shaft = (l, h, w, color = green, glow = 0.073) => site.beam(color, p(u, l), p(u, h), w, w, 1, glow)
  site.beam(sand, p(u, 0.782, -0.491), p(u, 0.782, 0.491), 0.658, 1.223, 1, 0.061, 3)
  site.beam(coping, p(u, 1.409, -0.54), p(u, 1.409, 0.54), 0.765, 0.211, 1, 0.059, 3)
  shaft(1.448, 1.754, 0.394, bronze)
  shaft(1.731, 2.217, 0.255)
  shaft(2.206, 6.68, 0.141)
  for (const [h, w] of [
    [1.656, 0.543],
    [1.861, 0.349],
    [2.175, 0.304],
    [2.342, 0.212],
    [5.445, 0.204],
    [6.041, 0.216],
    [6.689, 0.231],
  ])
    shaft(h, h + 0.086, w, bronze)
  for (const sign of sides) {
    const x = u + sign * 0.514
    site.beam(green, p(u, 6.191), p(x, 6.191), 0.104, 0.129, 1, 0.062)
    fine.beam(bronze, p(u, 5.635), p(x, 6.182), 0.064)
    site.beam(bronze, p(x, 6.12), p(x, 6.31), 0.29)
    site.beam(0xffe1aa, p(x, 6.296), p(x, 6.921), 0.341, 0.341, 1.21, 6.966)
    site.beam(green, p(x, 6.903), p(x, 7.023), 0.456)
    site.beam(bronze, p(x, 7.018), p(x, 7.152), 0.26)
    fine.beam(bronze, p(x, 7.12), p(x, 7.27), 0.088)
    for (const d of sides)
      for (const q of sides)
        fine.beam(green, p(x + d * 0.179, 6.275, q * 0.178), p(x + d * 0.179, 6.945, q * 0.178), 0.027)
  }
}
function parapet(site, fine, a, b, phase) {
  const mid = tenthPath.at((a.t + b.t) / 2)
  for (const s of sides) {
    const u = s * edge
    const support = (shape, h, w, d, color, shine = 0.03) =>
      site.beam(color, shape(u, h, -d / 2), shape(u, h, d / 2), w, 0.116, 1, shine, 3)
    const x = mid.point
    site.beam(sand, x(u, 0.88, -0.18), x(u, 0.88, 0.18), 0.325, 1.09, 1.074, 0.073, 3)
    support(x, 1.379, 0.439, 0.511, coping, 0.042)
    support(x, 0.453, 0.406, 0.495, coping, 0.051)
    const n = 10
    const u0 = a.point(u, 0.41),
      u1 = b.point(u, 0.41)
    for (let i = 0; i < n; i++) {
      if (i === n / 2 || (i === 0 && (phase - 1) % 4 === 0)) continue
      const k = i / n
      const baluster = (d) => u0.map((v, j) => v + (u1[j] - v) * (k + d))
      const a0 = baluster(-0.026),
        a1 = baluster(0.026)
      a0[1] += 0.438
      a1[1] += 0.438
      fine.beam(i % 2 ? 0xc0b29f : 0xb7aa97, a0, a1, 0.184, 0.887, 1.12, 0.092, 3)
    }
    if (phase % 4 === 0) {
      const p = b.point
      site.beam(sand, p(u, 0.886, -0.194), p(u, 0.886, 0.194), 0.381, 1.066, 1.019, 0.042, 3)
      support(p, 1.433, 0.535, 0.557, coping)
    }
  }
}
function joints(site, p) {
  for (const [a, b, h] of [
    [-outer, walkUp, 0.161],
    [walkUp, median, 0.006],
    [track, walkDown, 0.006],
    [walkDown, outer, 0.161],
  ]) {
    site.beam(0x564c43, p(a, h), p(b, h), 0.125, 0.016)
    for (const s of sides)
      site.beam(0x928b7c, p(a, h + 0.004, s * 0.091), p(b, h + 0.004, s * 0.091), 0.045, 0.023)
  }
}
function arrows(signs) {
  const tile = stencil(signs)
  for (const t of [-255.384, -176.71, -78.71, 12.11, 103.817, 193.81, 281.554, 372.697]) {
    for (const sign of sides) {
      const { world } = tenthPath.at(t + sign * 0.219)
      trackMark(tile, (x, z) => world(x + trackCenter - sign * 0.995, 0.017, z), -sign, sign, 1.016, 2.351)
    }
  }
}
export function tenthRide(scene, works, site, signs, arches) {
  const fine = works.site('Tenth Avenue · concrete balusters', ...tenthFrame)
  const surface = surfacing(scene, works.night, 'Southeast 10th Avenue Bikeway')
  const stations = [
    tenthEast,
    -236.366,
    -211.98,
    -186.64,
    ...arches.slice(0, 3),
    -61.76,
    -37.431,
    arches[3],
    26.965,
    51.236,
    ...arches.slice(4),
    209.681,
    237.42,
    265.348,
    293.154,
    321.066,
    349.773,
    378.271,
    tenthWest,
  ]
  const strips = [
    [-outer, walkUp, 0.157],
    [walkUp, median, 0],
    [median, track, 0.154],
    [track, walkDown, 0],
    [walkDown, outer, 0.157],
  ]
  const floors = strips.map(() => [])
  const rows = []
  let prev,
    phase = 0
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      b = stations[i]
    const n = Math.round((b - a) / 3.366)
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const t = a + ((b - a) * j) / n
      const row = tenthPath.at(t)
      const { point, world, dx, dz } = row
      const across = toSun.x * dz - toSun.z * dx,
        along = toSun.x * dx + toSun.z * dz
      const slice = { ...row, first: [] }
      for (let k = 0; k < strips.length; k++) {
        const [l, r, y] = strips[k]
        const part = surface.row((u) => world(u, y), l, r, t, 10, i - 1 + j / n, across, along, phase)
        slice.first.push(part)
        floors[k].push([world(l, y), world(r, y)])
        if (prev) surface.connect(prev.first[k], part)
      }
      if (prev) {
        parapet(site, fine, prev, row, phase)
        markStrip(prev, row, 10.361)
      }
      if (j === n || !j) {
        if (t !== tenthWest) for (const s of sides) standard(site, fine, point, s)
        if (arches.includes(t) || t === tenthEast || t === tenthWest) joints(site, point)
      }
      rows.push(row)
      prev = slice
      phase++
    }
  }
  const ribbon = (l, r, a, b, tint, brightness = 1, g = 0.031, mat = 3) => {
    const profile = rows.map(({ point: p }) => [p(l, a), p(r, a), p(r, b), p(l, b)])
    site.loft(tint, profile, brightness, g, mat)
  }
  ribbon(-outer, outer, -0.656, -0.011, 0x9a9287, 0.812, 0.02)
  for (const [l, r, h] of strips) if (h > 0) ribbon(l, r, -0.021, h - 0.008, 0xc2b6a7, 0.884)
  for (const s of sides) {
    const u = s * edge
    ribbon(u - 0.357, u + 0.357, -0.21, 0.364, sand, 0.957, 0.037)
    ribbon(u - 0.265, u + 0.265, 0.359, 0.477, coping, 1.028, 0.052)
    ribbon(u - 0.242, u + 0.242, 1.23, 1.368, sand, 1.057, 0.07)
    ribbon(u - 0.28, u + 0.28, 1.352, 1.448, coping, 1.037, 0.078)
    ribbon(u - 0.404, u + 0.404, -0.542, -0.362, 0xb8a893, 0.896, 0.024)
    ribbon(u - 0.281, u + 0.281, 1.321, 1.352, 0x756a5c, 0.74)
  }
  for (const floor of floors) deckFloor(floor)
  if (signs) arrows(signs)
  trim(fine, 317)
  surface.finish()
}
