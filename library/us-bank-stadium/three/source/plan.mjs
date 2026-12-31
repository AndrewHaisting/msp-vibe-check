import * as T from 'three'
import { V, geometry } from './kit.mjs'

export const rad = Math.PI / 180
export const SIDE = 302, END = 110, CORNER = 14, FRONT = 38.4
const b1 = Math.asin(49 / SIDE)
const c1 = { x: 49 - CORNER * Math.sin(b1), z: -FRONT + SIDE * (1 - Math.cos(b1)) + CORNER * Math.cos(b1) }
const b2 = Math.asin(-c1.z / (END - CORNER))
const c2x = c1.x + CORNER * Math.cos(b2) - END * Math.cos(b2)
export const SIDE_ANGLE = b1 / rad, END_ANGLE = 90 - b2 / rad

function quarter(t) {
  if (t <= b1) return { x: 0, z: -FRONT + SIDE, r: SIDE }
  if (t <= Math.PI / 2 - b2) return { x: c1.x, z: c1.z, r: CORNER }
  return { x: c2x, z: 0, r: END }
}
function fold(deg) {
  const d = ((deg % 360) + 360) % 360
  const sx = d <= 180 ? 1 : -1, e = d <= 180 ? d : 360 - d, sz = e <= 90 ? 1 : -1
  return { sx, sz, t: (e <= 90 ? e : 180 - e) * rad }
}
export function at(deg, d, y) {
  const { sx, sz, t } = fold(deg), c = quarter(t), r = c.r + d
  return V(sx * (c.x + r * Math.sin(t)), y, sz * (c.z - r * Math.cos(t)))
}
export const outward = deg => V(Math.sin(deg * rad), 0, -Math.cos(deg * rad))
const breaks = []
for (const q of [0, 180]) for (const a of [SIDE_ANGLE, END_ANGLE, 90, 180 - END_ANGLE, 180 - SIDE_ANGLE, 180]) breaks.push(q + a)
export const radiusAt = deg => quarter(fold(deg).t).r

export function samples(a, b, d, step) {
  const out = [a], cuts = [-360, 0, 360].flatMap(k => breaks.map(x => x + k)).filter(x => x > a + 1e-6 && x < b - 1e-6).concat(b)
  let p = a
  for (const c of cuts) {
    const n = Math.max(1, Math.ceil((c - p) * rad * (radiusAt((p + c) / 2) + d) / step))
    for (let i = 1; i <= n; i++) out.push(p + (c - p) * i / n)
    p = c
  }
  return out
}
export const lengthOf = (a, b, d) => {
  let s = 0, p = a
  for (const c of [-360, 0, 360].flatMap(k => breaks.map(x => x + k)).filter(x => x > a && x < b).concat(b)) { s += (c - p) * rad * (radiusAt((p + c) / 2) + d); p = c }
  return s
}
export function advance(a, s, d) {
  let p = a, left = s
  for (const c of [-360, 0, 360].flatMap(k => breaks.map(x => x + k)).filter(x => x > a).concat(a + 400)) {
    const r = radiusAt((p + Math.min(c, p + 1)) / 2) + d, l = (c - p) * rad * r
    if (l >= left) return p + left / r / rad
    left -= l; p = c
  }
  return p
}

export function sweep(section, material, angles, profile, tile = 4, flip = false) {
  for (let k = 0; k + 1 < profile.length; k++) {
    const [d0, y0] = profile[k], [d1, y1] = profile[k + 1]
    const pos = [], nor = [], uv = [], idx = []
    let run = 0
    angles.forEach((a, i) => {
      const p = at(a, d0, y0), q = at(a, d1, y1), o = outward(a)
      const l = Math.hypot(d1 - d0, y1 - y0) || 1, s = flip ? -1 : 1
      const n = o.clone().multiplyScalar(-(y1 - y0) / l * s).add(V(0, (d1 - d0) / l * s, 0))
      if (i) run += p.distanceTo(at(angles[i - 1], d0, y0))
      pos.push(p.x, p.y, p.z, q.x, q.y, q.z); nor.push(n.x, n.y, n.z, n.x, n.y, n.z)
      uv.push(run / tile, 0, run / tile, l / tile)
      if (i) { const e = i * 2; flip ? idx.push(e - 2, e + 1, e, e - 2, e - 1, e + 1) : idx.push(e - 2, e, e + 1, e - 2, e + 1, e - 1) }
    })
    section.add(material, geometry(pos, nor, uv, idx))
  }
}

export const ring = (from, to, d, step = 3) => samples(from, to, d, step)
export const angleOf = (x, d, south = false) => { const a = Math.asin(x / (SIDE + d)) / rad; return south ? 180 - a : a }
export const reach = (a, l, d) => l / (radiusAt(a) + d) / rad
export const yaw = a => -a * rad
export const NORTH = [-SIDE_ANGLE, SIDE_ANGLE], SOUTH = [180 - SIDE_ANGLE, 180 + SIDE_ANGLE]
export const UPPER = [-76, 230], TERRACE = [230, 254]
export const CLUB = { northwest: [-43, -SIDE_ANGLE], north: NORTH, northeast: [SIDE_ANGLE, 90.8], southeast: [120.8, 180 - SIDE_ANGLE], south: SOUTH, southwest: [180 + SIDE_ANGLE, 230] }
export const DECK = { concourse: 33.86, club: 31.3, landing: 42.28, loge: 42.4, upper: 43.3, suites: 45.9, column: 48.5, hall: 57.4, outer: 59.5, edge: 62.4, block: 51.6 }
export const outline = [[-126.1, -18.4], [-134.4, -45.4], [-135.5, -56.3], [-128.4, -63.6], [-98.6, -95.2], [-86, -109], [-80, -111.2], [28, -109.4], [86, -94.6], [128.4, -64], [133.2, -13], [134.6, 21], [129.6, 43], [98.6, 95.6], [66.6, 98.9], [-32, 112], [-101.7, 87.1]]
export function clearance(a) {
  const o = at(a, 30, 0), n = outward(a)
  const hits = outline.map(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length], dx = bx - ax, dz = bz - az, k = n.x * dz - n.z * dx
    if (Math.abs(k) < 1e-9) return Infinity
    const t = ((ax - o.x) * dz - (az - o.z) * dx) / k, u = ((ax - o.x) * n.z - (az - o.z) * n.x) / k
    return t > 0 && u >= 0 && u <= 1 ? t : Infinity
  })
  return 30 + Math.min(...hits)
}
