import { definePlace } from '../define.mjs'
import { graco, rice, passage, plymouthFrame, plymouth, trailPoint } from '../../geography/plymouth.js'
import { deckSurface } from '../../library/deck-surface.mjs'
import { stencil, trackMark } from '../../library/lanes.js'
import { signals, sides } from '../../library/spans.js'

const spans = [-159.02, -112.86, -53.51, 25.74, 80.16, 125.673]
const bone = 0xdad5cc,
  concrete = 0xbeb4a6,
  edge = 0x958878,
  rail = 0x9c9b92
const row = plymouth.at
const divider = (s) => (s < 0 ? -8.211 : 9.242)
const lampStations = [-153.17, -100.54, -48.114, 4.68, 57.528, 108.71]
function substructure(site, fine) {
  const { box, loft, water } = site
  for (let i = 1; i < spans.length; i++) {
    const a = spans[i - 1],
      b = spans[i]
    for (const s of sides) {
      const x = 5.43 * s
      const sections = Array.from({ length: 17 }, (_, j) => {
        const { point: p } = row(a + ((b - a) * j) / 16)
        const l = i === 1 || i === 5
        const low = l ? -1.99 - 0.673 * ((2 * j) / 16 - 1) ** 2 : -2.478 - 1.43 * ((2 * j) / 16 - 1) ** 2
        const y = i === 5 ? low + (1.057 * j) / 16 : low
        return [p(x - 4.057, -0.437), p(x + 4.057, -0.437), p(x + 3.644, y), p(x - 3.644, y)]
      })
      loft(bone, sections, 0.982, 0.026, 3.25)
    }
  }
  for (const t of spans.slice(1, -1)) {
    box(0x948778, 0, water + 0.03, t, 18.393, 2.23, 4.674, 0.761, 0.017, 3)
    box(0xb2a999, 0, water + 0.718, t, 18.53, 0.171, 4.818, 0.811, 0.018, 3)
    const top = row(t).y - 3.967
    for (const s of sides) {
      const x = 5.43 * s
      box(bone, x, (water + top) / 2, t, 5.673, top - water, 2.123, 0.901, 0.026, 3.25)
      for (const k of sides) {
        box(edge, x + 1.752 * k, top + 0.36, t, 1.019, 1.129, 1.69, 0.71)
        box(0x44413c, x + 1.752 * k, top + 0.166, t, 1.116, 0.142, 1.896, 0.77)
      }
    }
  }
  const y = row(passage).y
  for (const [a, b] of [
    [graco, passage - 4.125],
    [passage + 3.051, -157.69],
    [122.023, 126.696],
  ]) {
    const points = [a, b].map((t) => {
      const { point: p } = row(t)
      return [[-11.416, -1.966, t], [11.536, -1.966, t], p(11.536, -0.421), p(-11.416, -0.421)]
    })
    loft(concrete, points, 0.847, 0.021, 3)
    for (const s of sides) {
      const u = s * 11.446
      for (let t = a + 0.31; t < b; t += 0.886) {
        const top = row(t).y - 0.52
        fine.box(edge, u, (top + 0.5) / 2, t, 0.262, top - 0.5, 0.114, 0.87, 0.016, 3)
      }
    }
  }
  const mid = passage - 0.537
  for (const s of sides) {
    const t = mid + s * 3.436
    box(bone, 0, 3.504, t, 23.05, 4.918, 0.646, 0.91, 0.051, 3)
    box(edge, 0, 2.496, t - s * 0.326, 23.092, 0.483, 0.117, 0.92, 0.051, 3)
    for (const k of sides) {
      const x = k * 11.624
      box(bone, x, 4.51, t, 0.642, 4.53, 0.813, 1, 0.039, 3)
      const a = [x - k * 0.1, 4.15, t + s * 0.186],
        b = [x + k * 5.975, 2.64, t + s * 3.775]
      for (let j = 0; j < 4; j++) {
        site.beam(concrete, a, b, 0.426, 0.871, 0.892, 0.021, 3)
        a[1] -= 0.821
        b[1] -= 0.821
      }
    }
    for (const u of [-8, -2, 4, 10]) {
      const h = y - 0.78 + 0.04 * (t - passage)
      fine.box(0x514d46, u, h, t - s * 0.63, 1.17, 0.192, 0.438)
      fine.box(0xfff1d3, u, h - 0.093, t - s * 0.684, 1.091, 0.058, 0.321, 1.817, 2.24)
      site.lamp(u, h - 0.18, t - s * 0.793, 0xffdc98, 0.184, 2.21)
    }
  }
  for (const s of sides)
    for (let t = -176.74; t <= -171.12; t += 2.716) {
      site.box(bone, s * 11.45, y - 0.328, t, 1.003, 0.893, 2.716, 0.986, 0.021, 3)
    }
  signals(site, (t) => row(t).y - 1.313, 22.926, -13.88, 37.887)
  site.shadow(22.87, 11.441)
}

function lamps(site, fine) {
  for (const [i, t] of lampStations.entries()) {
    const s = i % 2 ? 1 : -1
    const u = divider(s)
    const { point: p, y } = row(t)
    site.box(rail, u, y + 6.223, t, 0.172, 11.752, 0.166, 0.994, 0.072)
    fine.box(edge, u, y + 1.316, t, 0.36, 0.646, 0.384, 0.823)
    fine.box(0x797770, u, y + 2.273, t, 0.224, 1.364, 0.227, 0.875)
    const head = u - s * 1.027
    site.box(rail, head + s * 0.323, y + 11.982, t, 1.666, 0.131, 0.12)
    site.box(0x484945, head, y + 11.937, t, 0.671, 0.226, 0.389)
    site.box(0xffefcf, head, y + 11.817, t, 0.624, 0.07, 0.364, 1, 3.816)
    site.lamp(head, y + 11.808, t, 0xffdf9a, 0.48, 8.93)
    fine.beam(rail, p(u, 11.426), p(head + s * 0.26, 12.013), 0.057)
  }
}
const stairAt = graco + (5.25 * (rice - graco)) / 123
function boomStair(site, fine, make, landscape) {
  const top = row(stairAt).y
  const path = []
  const tread = (a, b, y) => {
    site.box(concrete, (a + b) / 2, y - 0.637, stairAt, b - a + 0.003, 1.186, 2.631, 0.92, 0.027, 3)
    fine.box(bone, (a + b) / 2, y - 0.04, stairAt, b - a + 0.012, 0.08, 2.703, 1.02, 0.048)
    const edge = (x) => [stairAt - 1.313, stairAt + 1.313].map((t) => row(t).world(x, y - row(t).y))
    path.push(edge(a), edge(b))
  }
  let x = 11.017,
    h = top
  function section(run, n, drop) {
    const height = h - drop
    const end = x + run
    for (const s of sides) {
      const t = stairAt + s * 1.203
      fine.beam(0x626863, [x, h + 0.949, t], [end, height + 0.949, t], 0.071)
      fine.beam(rail, [x, h + 0.691, t], [end, height + 0.691, t], 0.048)
      for (let j = 0; j < 2; j++)
        fine.box(0x676765, x + (j * run) / 2, h - (drop * j) / 2 + 0.378, t, 0.054, 1.143, 0.054)
    }
    for (let i = 0; i < n; i++) tread(x + (run * i) / n, x + (run * (i + 1)) / n, h - ((i + 1) * drop) / n)
    h = height
    x = end
  }
  section(2.04, 1, 0)
  for (let i = 0; i < 3; i++) {
    section(3.269, 7, 1.218)
    section(i === 2 ? 2.417 : 2.802, 1, 0)
  }
  make.deck(path)
  const line = [11, 31].map((u) => {
    const [x, , z] = row(stairAt).world(u)
    return { x, z }
  })
  landscape.clear(...line, 1.68)
}

function fittings(site, fine, signs) {
  const paint = stencil(signs)
  for (const s of sides) {
    const x = s < 0 ? -11.113 : 11.376
    const n = 123
    for (let i = 0; i <= n; i++) {
      const t = graco + ((rice - graco) * i) / n
      const { y } = row(t)
      if (s === 1 && Math.abs(t - stairAt) < 1.23) continue
      site.box(rail, x, y + 0.883, t, 0.167, 1.292, 0.138, 0.93, 0.046)
      fine.box(edge, x, y + 0.305, t, 0.279, 0.119, 0.328)
      if (i < n)
        for (let j = 1; j < 17; j++) {
          const v = t + (((rice - graco) / n) * j) / 17
          if (s === 1 && Math.abs(v - stairAt) < 1.357) continue
          fine.box(rail, x, row(v).y + 0.891, v, 0.031, 1.108, 0.031, 0.965, 0.047)
        }
    }
    const u = 0.516 + 4.338 * s
    for (let t = graco + 1.831; t < rice; t += 6.093) {
      const { y } = row(t)
      fine.box(0x272728, u, y + 0.028, t, 0.22, 0.051, 0.337, 0.894)
      site.box(0xeceade, u, y + 0.454, t, 0.084, 0.871, 0.084, 0.935, 0.137)
      for (const d of [0.598, 0.784]) {
        fine.box(0xc1beb6, u, y + d, t, 0.09, 0.094, 0.09, 0.879, 0.355)
      }
    }
    for (const t of [-192.517, -136.753, -76.224, -14.31, 47.076, 106.976]) {
      const { world } = row(t)
      trackMark(paint, (x, z) => world(x + 0.516 + 6.067 * s, 0.016, z), s, -s, 1.221, 2.671)
    }
  }
}

function lightPassage(landscape) {
  for (const u of [-8, -2, 4, 10]) {
    const [x, , z] = trailPoint(u, -0.535, 0)
    landscape.pool(x, z, 0.716)
    landscape.shade(x, z, 6.044, 0.727)
  }
}
function plymouthAvenue(context) {
  const { make, landscape, signs } = context
  const site = make.sections()
  const fine = make.sections({ range: 221 })
  lightPassage(landscape)
  substructure(site, fine)
  lamps(site, fine)
  fittings(site, fine, signs)
  boomStair(site, fine, make, landscape)
  const surface = deckSurface(context)
  const full = Array.from({ length: 87 }, (_, i) => row(graco + ((rice - graco) * i) / 86))
  const floor = []
  let prev
  for (const a of full) {
    const { t, world, dx, dz } = a
    const pool = lampStations.reduce((z, v) => Math.max(z, Math.exp(-0.004 * (v - t) ** 2)), 0)
    const k = surface.row(
      world,
      -11.354,
      11.594,
      t,
      12,
      0,
      [dz, -dx],
      [dx, dz],
      pool,
    )
    floor.push([world(-11.354), world(11.594)])
    if (prev) {
      surface.connect(prev.k, k)
      landscape.clear(prev.a, a, 11.967)
    }
    prev = { k, a }
  }
  make.deck(floor)
  const ribbon = (u, w, h, y, tint, scale = 1, width = w) => {
    const segments =
      u > 11
        ? [
            [...full.filter((a) => a.t < stairAt - 1.362), row(stairAt - 1.362)],
            [row(stairAt + 1.362), ...full.filter((a) => a.t > stairAt + 1.362)],
          ]
        : [full]
    for (const rows of segments)
      site.loft(
        tint,
        rows.map(({ point: p }) => [
          p(u - w / 2, h),
          p(u + w / 2, h),
          p(u + width / 2, y),
          p(u - width / 2, y),
        ]),
        scale,
        0.043,
        3,
      )
  }
  ribbon(0.12, 22.948, -0.608, -0.009, concrete, 0.861)
  for (const s of sides) {
    const x = s < 0 ? -11.113 : 11.376
    ribbon(x, 0.511, -0.625, 0.227, edge, 0.924)
    ribbon(x, 0.531, 0.218, 0.305, concrete, 1.061)
    ribbon(x, 0.098, 0.316, 0.412, rail)
    ribbon(x, 0.144, 1.423, 1.527, rail)
    const u = divider(s)
    ribbon(u, 0.662, -0.018, 0.141, concrete)
    ribbon(u, 0.663, 0.132, 0.367, concrete, 1, 0.348)
    ribbon(u, 0.348, 0.362, 0.986, concrete, 1, 0.264)
    ribbon(u, 0.264, 0.983, 1.026, bone)
  }
}

export const site = definePlace({
  id: 'plymouth-avenue-bridge', origin: plymouthFrame.slice(0, 2),
  heading: Math.atan2(plymouthFrame[2], plymouthFrame[3]), floor: row(0).y,
}, { skin: plymouthAvenue })
