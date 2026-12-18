import * as T from 'three'
import { batch, V, surface } from './model.js'
import { grade, start, end, pitch, inner, outer, directions, station } from './alignment.js'
import { nearDetail, reflectedDetail } from './detail.js'
import { cast } from './deck.js'
import { jacket, galvanised, banding } from './cable-light.js'

const height = (z) => 15.74 + 0.002564 * (z - 74.38) ** 2
const slope = (z) => 0.005128 * (z - 74.38)
const across = V(1, 0, 0)
const size = V(1, 1, 1)
const fork = cast([
  [-0.298, 0.083, 0.096, 0.022, 0.045],
  [-0.259, 0.088, 0.103, 0.026, 0.082],
  [-0.184, 0.061, 0.116, 0.019, 0.11],
  [-0.078, 0.059, 0.107, 0.021, 0.121],
  [-0.042, 0.07, 0.136, 0.019, 0.122],
  [0.018, 0.066, 0.149, 0.023, 0.121],
])
const edge = cast([
  [-0.5, 0.97, 0.966, 0.027],
  [-0.411, 1, 1, 0.054],
  [0.411, 1, 1, 0.054],
  [0.5, 0.97, 0.966, 0.027],
])
const capRing = new T.LatheGeometry(
  [
    [0.064, -0.091],
    [0.057, -0.097],
    [0.036, -0.1],
    [0.027, -0.101],
    [0.025, -0.109],
  ].map(([r, h]) => new T.Vector2(r, h)),
  14,
)
const strap = new T.CylinderGeometry(0.023, 0.021, 0.168, 10).rotateX(Math.PI / 2)
const ring = new T.CylinderGeometry(0.5, 0.5, 1, 20).rotateX(Math.PI / 2)
const swivel = new T.CylinderGeometry(0.5, 0.5, 1, 16).rotateZ(Math.PI / 2)
const bolt = new T.CylinderGeometry(0.5, 0.5, 1, 6).rotateZ(Math.PI / 2)
const taper = new T.CylinderGeometry(0.092, 0.065, 0.194, 14)
const rounded = new T.CylinderGeometry(0.114, 0.114, 0.051, 14)
const housing = new T.CylinderGeometry(0.071, 0.107, 0.149, 12)
const bulb = new T.CylinderGeometry(0.046, 0.063, 0.114, 14)
const web = cast([
  [-0.435, 0.143, 0.409, 0.042],
  [-0.395, 0.184, 0.513, 0.052],
  [-0.283, 0.208, 0.64, 0.046],
  [-0.143, 0.246, 0.722, 0.046],
])
const wrapRadius = 0.201

// Fine hardware is below a pixel long before the hangers are.
for (const shape of [fork, capRing, strap, bolt]) nearDetail(shape, 35)
for (const shape of [taper, rounded, housing, edge]) nearDetail(shape, 62, null, 55)
nearDetail(web, 101, null, 62)
nearDetail(swivel, 27, nearDetail(new T.CylinderGeometry(0.5, 0.5, 1, 5).rotateZ(Math.PI / 2), 82), 55)
nearDetail(ring, 49, new T.CylinderGeometry(0.5, 0.5, 1, 6).rotateX(Math.PI / 2), 60)
nearDetail(bulb, 78, new T.CylinderGeometry(0.046, 0.063, 0.114, 5))

function saddleBand(parts, bulbs, m, x, at, angle, near) {
  const { paint, zinc, iron, oxide } = m
  const { place, beam, box } = parts
  const tilt = new T.Quaternion().setFromAxisAngle(across, -angle)
  function point(a, b, c) {
    return V(a, b, c).applyQuaternion(tilt).add(at)
  }
  function fit(shape, mat, a, b, c, w, h, d, tint) {
    place(shape, mat, point(a, b, c), V(w, h, d), tilt, tint)
  }
  fit(ring, paint, 0, 0, 0, 0.474, 0.474, 0.742)
  fit(web, paint, 0, 0, 0, 1, 1, 1, 0xb8bec0)
  for (const side of directions) {
    fit(edge, paint, 0, side * 0.171, 0, 0.481, 0.108, 0.71, 0xdce1d6)
    fit(ring, paint, 0, 0, side * 0.361, 0.49, 0.49, 0.021, 0x90999b)
    if (near) {
      for (let i = -2; i <= 2; i++) {
        const z = 0.135 * i
        fit(bolt, oxide, 0, side * 0.173, z, 0.539, 0.052, 0.052)
        fit(swivel, iron, 0, side * 0.173, z, 0.493, 0.069, 0.069)
      }
    }
    const pin = point(0, -0.342, side * 0.141)
    const { y, z } = pin
    const base = grade(z) - 0.247
    const cap = y - 0.36
    place(swivel, zinc, pin, V(0.319, 0.178, 0.178))
    place(swivel, iron, pin, V(0.336, 0.119, 0.119), undefined, 0xe2d1bd)
    place(taper, zinc, V(x, cap + 0.088, z), size)
    if (near) {
      place(capRing, iron, V(x, cap + 0.088, z), size)
      fit(strap, zinc, 0, -0.266, side * 0.407, 1, 1, 1, 0xa8a4a1)
      fit(ring, iron, 0, -0.265, side * 0.49, 0.061, 0.061, 0.032)
      for (const wing of directions) {
        const rot = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), wing === 1 ? 0 : Math.PI)
        place(fork, zinc, pin, size, rot, 0xbcc0be)
        place(bolt, oxide, V(x + 0.17 * wing, y, z), V(0.011, 0.019, 0.019))
      }
    } else box(zinc, x, y - 0.104, z, 0.13, 0.238, 0.094)
    beam(zinc, [x, base, z], [x, cap + 0.014, z], 0.053, true)
    box(paint, x, base + 0.035, z, 0.338, 0.071, 0.236)
    place(rounded, zinc, V(x, base + 0.085, z), V(0.797, 1, 0.797))
    place(
      taper,
      zinc,
      V(x, base + 0.188, z),
      V(0.82, 1, 0.82),
      new T.Quaternion().setFromAxisAngle(across, Math.PI),
    )
  }
  const midZ = at.z + 0.342 * Math.sin(angle)
  const low = grade(midZ)
  const clear = at.y - 0.704 - low
  const ties = Math.floor(clear / 4.9)
  const offset = 0.141 * Math.cos(angle)
  for (let i = 1; i <= ties; i++) {
    const h = low + (clear * i) / (ties + 1)
    box(iron, x, h, midZ, 0.04, 0.022, offset * 2)
    for (const s of directions) box(zinc, x, h, midZ + s * offset, 0.109, 0.056, 0.109)
  }
  if (Math.abs(x) > 20) lantern(parts, bulbs, m, x, at.y, at.z)
}

function lantern(parts, { details, flare }, m, x, y, z) {
  const a = Math.sign(x)
  const p = x + 0.445 * a
  const color = 0xe7f7ff
  parts.box(m.zinc, x + 0.307 * a, y + 0.094, z, 0.411, 0.061, 0.19)
  parts.beam(m.paint, [x + 0.164 * a, y - 0.116, z], [x + 0.395 * a, y + 0.081, z], 0.048)
  parts.place(rounded, m.iron, V(p, y + 0.157, z), size)
  parts.place(housing, m.zinc, V(p, y + 0.249, z), size)
  details.place(bulb, m.lantern, V(p, y + 0.381, z), size, undefined, color)
  flare(p, y + 0.362, z, 1.465, color, 1.3)
}

class MainCable extends T.Curve {
  getPoint(t, p = new T.Vector3()) {
    const z = station(25 * t)
    return p.set(0, height(z), z)
  }
}

function anchorage(parts, bulbs, m, x, a, b, c, k) {
  const { paint, casing, zinc } = m
  const top = c + k * a,
    bottom = c + k * b
  parts.beam(casing, [x, top, a], [x, bottom, b], wrapRadius * 2, true)
  const dir = Math.sign(b - a)
  const q = new T.Quaternion().setFromAxisAngle(across, -Math.atan(k))
  const count = Math.round(Math.abs(b - a) / pitch)
  for (let j = 1; j < count; j++) {
    const z = a + j * dir * 7.43,
      y = c + k * z
    parts.place(ring, paint, V(x, y, z), V(0.464, 0.464, 0.19), q)
    if (Math.abs(x) > 20) lantern(parts, bulbs, m, x, y, z)
  }
  const z = b - dir * 4.43
  const y = c + k * z
  parts.beam(zinc, [x, y, z], [x, bottom, b], 0.509, true)
  parts.place(ring, paint, V(x, y, z), V(0.729, 0.729, 0.093), q)
  if (dir < 0) parts.box(paint, x, bottom - 0.65, b, 0.86, 2.286, 1.78)
  else {
    const socket = b - .207
    parts.place(ring, zinc, V(x, c + k * socket, socket), V(.908, .908, .148), q)
    parts.beam(zinc, [x, bottom, b], [x, bottom + k * .64, b + .64], .506, true)
  }
}

export function suspension(parent, m, bulbs, night) {
  const parts = batch(parent)
  const lantern = bulbs.lens.clone()
  lantern.emissive = bulbs.lens.emissive
  lantern.onBeforeCompile = bulbs.lens.onBeforeCompile
  lantern.emissiveIntensity = 0.081
  const finish = {
    lantern,
    paint: banding(m, night),
    zinc: galvanised(m, night),
    iron: surface(0x958d81, { metalness: 0.73, roughness: 0.427 }),
    oxide: surface(0x6d5338, { metalness: 0.58, roughness: 0.628 }),
    casing: jacket(m, night),
  }
  const curve = new MainCable()
  const shape = reflectedDetail(
    new T.TubeGeometry(curve, 144, wrapRadius, 18), 79,
    new T.TubeGeometry(curve, 48, wrapRadius, 6),
  )
  for (const x of [-outer, -inner, inner, outer]) {
    parts.place(shape, finish.casing, V(x, 0, 0), size)
    let previous
    for (let j = 1; j < 25; j++) {
      const angle = Math.atan(slope(station(j)))
      const z = station(j) - 0.342 * Math.sin(angle)
      const at = V(x, height(z), z)
      const near = x === -outer && z < 101
      saddleBand(parts, bulbs, finish, x, at, angle, near)
      if (Math.abs(x) > 20 && previous) {
        let p = previous
        for (let i = 1; i <= 4; i++) {
          const t = i / 4
          const point = previous.clone().lerp(at, t)
          point.y -= 0.14 * 4 * t * (1 - t)
          parts.beam(m.dark, [x, p.y - 0.269, p.z], [x, point.y - 0.269, point.z], 0.024, true)
          p = point
        }
      }
      previous = at
    }
    anchorage(parts, bulbs, finish, x, start, -63.48, 53.01, 0.68148)
    anchorage(parts, bulbs, finish, x, end, 217.62, 152.86, -0.67375)
  }
  parts.finish(mat => mat === finish.casing)
}
