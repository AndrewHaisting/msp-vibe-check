import { definePlace } from '../define.mjs'
import { greenLine } from './green-line.mjs'
import { web, sections } from '../../library/webs.js'
import { sides, signals } from '../../library/spans.js'
import { deckSurface } from '../../library/deck-surface.mjs'
import { overhead } from './concourse.mjs'
import { barrier, campusMarkings } from './promenades.mjs'
import { doorsteps } from './approaches.mjs'
import { universityFrame, eastEnd, westEnd, walk, roadway, onCampus, northEdge } from '../../geography/campus.js'

const maroon = 0x932c3b,
  wine = 0x62202e,
  gold = 0xffbe38,
  steel = 0x5e5b5a
function blockM({ beam, box }, u, h, t) {
  const stroke = (a, b) =>
    beam(gold, [u, h + a[1], t + a[0]], [u, h + b[1], t + b[0]], 0.108, 0.387, 1.21, 0.49)
  for (const s of sides) {
    stroke([0, -0.43], [s * 0.65, 0.58])
    stroke([s * 0.65, 0.58], [s * 1.1, -0.72])
    for (const [v, w, y] of [
      [1.1, 0.78, -0.72],
      [0.65, 0.85, 0.72],
    ])
      box(gold, u, h + y, t + v * s, 0.109, 0.28, w, 1.21, 0.49)
  }
}

function foundation(site, piers) {
  const { box, beam, loft, water } = site
  const bottom = (t) =>
    roadway(t) - 2.98 - 2.43 * Math.max(0, 1 - Math.min(...piers.map((v) => Math.abs(t - v))) / 26) ** 2
  for (const t of piers) {
    const y = roadway(t)
    const base = water + 0.6
    box(0x91785f, 0, base, t, 23.52, 4.02, 4.88, 0.87, 0, 3)
    const top = y - 6.43
    for (const u of [-10, -5, 0, 5, 10]) {
      box(0xbcb7af, u, (base + top) / 2, t, 2.26, top - base, 3.4, 0.93, 0, 3)
      box(0xb7b1a5, u, base + 2.126, t, 2.45, 0.42, 3.57, 0.83)
    }
    box(0xc3b7a8, 0, top - 0.72, t, 22.3, 2.14, 3.63, 0.84, 0, 3)
    for (let u = -10; u <= 10; u += 2.5) {
      box(steel, u, top + 0.82, t, 0.78, 0.95, 1.33)
      box(0x7f7c76, u, top + 0.48, t, 0.92, 0.11, 1.53)
    }
  }
  for (let u = -10; u <= 10; u += 2.5) {
    const outer = Math.abs(u) > 9
    const n = outer ? 143 : 76
    loft(
      outer ? maroon : wine,
      sections(eastEnd, westEnd, n, (t) => web(t, u, bottom(t), roadway(t) - 0.36, outer ? 0.32 : 0.19)),
      outer ? 1.12 : 0.69,
    )
    loft(
      maroon,
      sections(eastEnd, westEnd, n, (t) => web(t, u, bottom(t) - 0.21, bottom(t), 0.78)),
      0.73,
    )
  }
  const along = (color, u, h, w, d, light = 1, glow = 0) =>
    beam(color, [u, roadway(eastEnd) + h, eastEnd], [u, roadway(westEnd) + h, westEnd], w, d, light, glow)
  along(0x655f57, 0, -0.33, 22.57, 0.619, 0.7)
  for (const s of sides) {
    along(0xb8b0a1, s * 10.832, 0.477, 0.59, 1.24, 0.83)
    along(0xcfc7b7, s * 10.832, 1.097, 0.663, 0.102, 0.92)
    for (const d of sides) {
      const u = s * 2.55 + d * 0.725
      along(0x413b39, u, 0.064, 0.154, 0.139)
      along(0x998b7d, u, 0.144, 0.076, 0.049)
    }
    along(0x282625, s * 2.55, 4.339, 0.034, 0.033)
    along(0xe3dbc3, s * 9.982, 4.927, 0.124, 0.121, 0.44, 0.37)
    for (const t of [-54, 22]) for (const d of sides) blockM(site, s * 10.49, roadway(t) - 1.81, t + d * 3.29)
  }
  const panels = piers
    .slice(1)
    .flatMap((t, i) => {
      const start = piers[i],
        len = t - start
      const n = Math.round(len / 6.5)
      return Array.from({ length: n }, (_, j) => start + (len * j) / n)
    })
    .concat(westEnd)
  for (const [j, t] of panels.entries()) {
    const low = bottom(t),
      road = roadway(t),
      y = walk(t)
    box(wine, 0, road - 1.5, t, 20.26, 1.56, 0.19, 0.72)
    box(steel, 0, y - 0.61, t, 22.8, 0.57, 0.28, 0.75)
    box(0x565651, 0, y - 0.909, t, 22.84, 0.09, 0.643, 0.75)
    for (const sign of sides) {
      const x = sign * 11.02
      box(maroon, x, (y + road) / 2, t, 0.296, y - road, 0.41)
      for (const d of sides) box(maroon, x, (y + road) / 2, t + d * 0.216, 0.443, y - road, 0.034)
      box(maroon, x - 0.87 * sign, road - 1.39, t, 2.33, 1.85, 0.29)
      beam(wine, [x - 0.08 * sign, road - 1.98, t], [x - 1.14 * sign, low + 0.22, t], 0.34, 0.4)
      box(wine, x - 1.02 * sign, (road + low) / 2, t, 0.76, road - low, 0.24)
      const u = sign * 2.4
      box(wine, u, road - 1.74, t, 0.25, 2.32, 0.21)
      if (j + 1 < panels.length)
        beam(wine, [u, road - 0.51, t], [u, roadway(panels[j + 1]) - 2.86, panels[j + 1]], 0.22, 0.22)
      if (j % 2 === 0) {
        box(0xffe3b1, sign * 7.79, y - 0.998, t, 0.495, 0.092, 1.635, 0.68, 1.84)
        box(0x595954, sign * 2.55, road + 4.75, t, 0.087, 0.86, 0.098)
      }
    }
  }
  for (const t of [eastEnd, westEnd]) {
    const dir = t > 0 ? 1 : -1,
      road = roadway(t),
      top = walk(t)
    box(0x8d8372, 0, (water + road) / 2, t + dir * 3.12, 26.2, road - water, 6.3, 0.88, 0, 3)
    for (const sign of sides)
      box(0xbab3a6, 12.1 * sign, (top + road) * 0.5, t + 0.54 * dir, 2.4, top - road, 1.22, 0.83, 0, 3)
  }
  signals(site, (t) => roadway(t) - 3.69, 21.5, -16, 35.2)
}

function washington(context) {
  const { make, landscape, signs } = context
  const site = make.sections()
  const piers = [eastEnd, -128, -54, 22, 97, 146, 190, 225, westEnd]
  foundation(site, piers)
  const skin = deckSurface(context)
  const stations = sections(eastEnd, westEnd, 72, (t) => t)
  const upper = [],
    lower = []
  const slab = [],
    north = [],
    south = []
  let prev, prior
  for (const t of stations) {
    const y = walk(t),
      road = roadway(t),
      left = northEdge(t),
      right = 11.22
    const top = (x) => onCampus(x, t)
    const street = (x) => onCampus(x, t, road)
    const a = skin.row(top, left, right, t, 5, left, right, 0, 0)
    const b = skin.row(street, -10.69, 10.69, t, 6, 0, 0, 0, 0)
    if (prev != null) {
      skin.connect(prev, a)
      skin.connect(prior, b)
    }
    prev = a
    prior = b
    upper.push([top(left), top(right)])
    lower.push([street(-10.7), street(10.7)])
    slab.push(web(t, (left + right) * 0.5, y - 0.417, y - 0.017, right - left))
    north.push(web(t, left, y - 0.647, y + 0.079, 0.374))
    south.push(web(t, right, y - 0.647, y + 0.079, 0.374))
  }
  site.loft(0xafa69b, slab, 0.84, 0, 3)
  for (const line of [north, south]) site.loft(maroon, line, 1.17)
  make.deck(upper)
  make.deck(lower)
  const axis = (t) => {
    const [x, , z] = onCampus(0, t)
    return { x, z }
  }
  landscape.clear(axis(eastEnd), axis(westEnd), 15.3)
  barrier(make, site)
  overhead(context, site)
  doorsteps(context, site, skin)
  campusMarkings(signs)
  site.shadow(22.6, 3.73)
}

export const site = definePlace({
  id: 'washington-avenue-bridge', origin: universityFrame.slice(0, 2),
  heading: Math.atan2(universityFrame[2], universityFrame[3]), floor: walk(0), hold: 1.95,
}, { skin: [washington, greenLine] })
