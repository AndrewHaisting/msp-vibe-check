import { definePlace } from '../define.mjs'
import { tenthFrame, tenthEast, tenthWest, tenthBents, tenthPath } from '../../geography/tenth.js'
import { arcade, sections, web } from '../../library/webs.js'
import { tenthRide } from './bikeway.mjs'
import { sides } from '../../library/spans.js'

const arches = [-162.31, -128.72, -93.81, -5.276, 83.442, 116.807, 149.546, 181.401]
const limestone = 0xb4a998,
  cap = 0xd4c6b3
const riverDatum = 11.34
const row = tenthPath.at
function ribs(site) {
  const levels = new Map()
  const shape = ([u, y, t]) => {
    if (!levels.has(t)) levels.set(t, row(t))
    const { point, y: deck } = levels.get(t)
    const n = Math.min(1, Math.max(0, (riverDatum - y - 4) / (riverDatum - site.water - 6)))
    return point(u, y - riverDatum + (riverDatum - deck) * n)
  }
  const curved = {
    water: site.water,
    box(color, u, y, t, w, h, d, ...coat) {
      site.beam(color, shape([u - w / 2, y, t]), shape([u + w / 2, y, t]), d, h, ...coat)
    },
    beam(color, a, b, ...rest) {
      site.beam(color, shape(a), shape(b), ...rest)
    },
    loft(color, rings, ...rest) {
      site.loft(
        color,
        rings.map((r) => r.map(shape)),
        ...rest,
      )
    },
  }
  arcade(curved, arches, riverDatum, {
    halfWidth: 9.1,
    ribs: [-7.524, -2.508, 2.508, 7.524],
    paint: limestone,
    cap,
    foot: 6.117,
    rise: 21.86,
    spandrel: 5.531,
  })
  for (let i = 0; i < arches.length; i++) {
    const t = arches[i]
    const broad = i >= 2 && i <= 4
    const { point: p } = row(t)
    for (const s of sides) {
      const x = s * 9.721
      const length = broad ? 5.192 : 2.287
      for (const [y, w, h, l, tint] of [
        [-0.952, 1.312, 1.184, length, limestone],
        [-0.593, 1.451, 0.244, length + 0.33, cap],
        [-1.625, 1.066, 0.184, length - 0.193, cap],
        [0.717, 0.732, 1.523, 1.977, limestone],
        [1.481, 0.812, 0.199, 2.156, cap],
      ]) {
        const u = y > 0 ? s * 10.088 : x
        site.beam(tint, p(u, y, -l / 2), p(u, y, l / 2), w, h, 1.041, 0.066, 3)
      }
      const floor = broad ? -27.334 : -12.53
      for (const q of sides) {
        const v = q * (length * 0.5 - 0.261)
        site.beam(cap, p(s * 9.626, floor, v), p(s * 9.626, -1.756, v), 0.202, 0.217, 0.877, 0.041, 3)
      }
      site.beam(
        0x887664,
        p(s * 9.615, -2.043, -length * 0.366),
        p(s * 9.615, -2.043, length * 0.366),
        0.15,
        0.213,
        0.82,
      )
    }
  }
}
function girders(site, stations) {
  for (const [j, t] of stations.entries()) {
    if (!j || j === stations.length - 1) continue
    const { point, y } = row(t)
    for (const u of [-7.01, -2.34, 2.34, 7.01]) {
      const base = Math.max(site.water, -7.836)
      const h = y - base
      site.beam(0x9a9186, point(u, -h), point(u, -2.244), 1.342, 1.424, 0.984, 0.033, 3)
      for (const s of sides)
        site.beam(limestone, point(u, -3.847), point(u + s * 1.66, -2.004), 1.111, 0.851, 0.841, 0.04, 3)
    }
    site.beam(0xa9a59b, point(-9.869, -2.121), point(9.869, -2.121), 1.728, 0.923, 0.813, 0.034, 3)
    for (const s of sides)
      site.beam(
        cap,
        point(s * 9.617, -2.23, -1.025),
        point(s * 9.617, -2.23, 1.025),
        0.673,
        0.726,
        0.87,
        0.056,
        3,
      )
  }
  const a = stations[0],
    b = stations.at(-1)
  const width = 9.157
  const bands = sections(a, b, Math.ceil((b - a) / 5.4), row)
  for (let j = -3; j <= 3; j++) {
    const u = (width * j) / 3
    const strip = (lo, hi, w) => bands.map(({ point }) => web(0, u, lo, hi, w).map((p) => point(...p)))
    site.loft(0x777d75, strip(-1.931, -0.553, 0.317), 0.773)
    site.loft(0x747770, strip(-1.978, -1.851, 0.731), 0.817)
  }
}
function landings(site) {
  for (const s of sides) {
    const t = s < 0 ? tenthEast : tenthWest
    const { point: p } = row(t)
    site.beam(
      limestone,
      p(-10.55, -5.577, s * 0.716),
      p(10.55, -5.577, s * 0.716),
      1.644,
      10.254,
      0.853,
      0.033,
      3,
    )
    site.beam(cap, p(-10.573, -1.549, s * 0.435), p(10.573, -1.549, s * 0.435), 2.08, 1.917, 0.873, 0.065, 3)
    for (const q of sides) {
      const u = 10.136 * q
      site.beam(limestone, p(u, -3.765, -s * 0.525), p(u, -3.765, 10.4 * s), 0.89, 7.828, 0.896, 0.025, 3)
      site.beam(0xbcad94, p(u, 0.128, -s * 0.525), p(u, 0.128, 10.4 * s), 0.927, 0.254, 0.979, 0.021, 3)
    }
  }
}
function tenth(context) {
  const site = context.make.sections()
  ribs(site)
  girders(site, [tenthEast, -227.847, -202.37, -180.11, arches[0]])
  girders(site, [arches.at(-1), ...tenthBents, tenthWest])
  landings(site)
  for (const t of [-90.392, -49.543, -9.014])
    for (const s of sides) {
      const { point } = row(t)
      site.box(0x383337, ...point(s * 10.407, -0.971), 0.56, 0.747, 0.739)
      site.lamp(...point(s * 10.687, -0.934), t === -49.543 ? 0x1aff8d : 0xff1e11, 0.399, 13.3)
    }
  tenthRide(context, site, arches)
  site.shadow(21.02, riverDatum)
}

export const site = definePlace({
  id: 'tenth-avenue-bridge', origin: tenthFrame.slice(0, 2),
  heading: Math.atan2(tenthFrame[2], tenthFrame[3]), floor: row(0).y,
}, { skin: tenth })
