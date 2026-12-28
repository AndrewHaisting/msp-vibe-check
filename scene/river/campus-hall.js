import { sides } from '../library/spans.js'
import { universityFrame, walk, onCampus, eastEnd, westEnd } from '../geography/campus.js'
import { glazing } from '../trails/glazing.js'
import { trim } from '../library/craft.js'
import { campusArt } from '../trails/campus-art.js'

const wine = 0x641e2e,
  maroon = 0x8f2437,
  cream = 0xd1cbc0,
  soffit = 0xf5eee0
const a = eastEnd + 0.67,
  b = westEnd - 0.67,
  bay = (b - a) / 68
const pt = (x, y, t) => [x, y + walk(t), t]
const columnHeight = 2.776
function canopy(site) {
  function roof(tint, u, h, v, k, thickness, light, glow) {
    site.loft(
      tint,
      [a, b].map((t) => [pt(u, h, t), pt(v, k, t), pt(v, k + thickness, t), pt(u, h + thickness, t)]),
      light,
      glow,
    )
  }
  roof(0x827767, -1.628, 3.607, 1.628, 3.607, 0.182, 1, 0.014)
  roof(0x686462, -2.074, 2.763, 2.074, 2.763, 0.104, 0.83, 0.153)
  for (const s of sides) {
    roof(soffit, s * 1.726, 2.768, s * 6.428, 3.362, 0.181, 1.31, 0.254)
    roof(0x756b60, s * 1.812, 2.949, s * 6.434, 3.544, 0.064, 1, 0.017)
    roof(0x94918b, s * 1.548, 2.811, s * 1.888, 2.856, 0.897, 0.882, 0.059)
    roof(0x554439, s * 6.326, 3.347, s * 6.452, 3.369, 0.274, 1, 0.049)
    for (const [u, h, w, d, c] of [
      [4.948, 3.07, 0.246, 0.341, wine],
      [4.928, 2.879, 0.299, 0.102, maroon],
      [1.775, 2.756, 0.118, 0.078, cream],
      [0.047, 2.736, 0.089, 0.103, 0x958e7e],
    ]) {
      site.beam(c, pt(u * s, h, a), pt(u * s, h, b), w, d, 1.15, 0.132)
    }
    const t = s > 0 ? b : a
    site.box(wine, 0, walk(t) + 3.338, t, 7.55, 0.861, 0.127, 1, 0.186)
    site.box(0x5c4944, 0, walk(t) + 3.491, t, 12.866, 0.254, 0.108)
    for (const wing of sides)
      site.loft(
        0x514743,
        [t - 0.052, t + 0.052].map((st) => [
          pt(3.46 * wing, 3.031, st),
          pt(6.435 * wing, 3.357, st),
          pt(6.44 * wing, 3.575, st),
          pt(3.46 * wing, 3.575, st),
        ]),
      )
    site.box(0x702136, 0, walk(t) + 2.541, t, 2.04, 0.43, 0.127, 1, 0.184)
    for (const k of sides) site.box(cream, k * 0.83, walk(t) + 2.779, t, 0.045, 0.32, 0.057)
    site.box(0x463935, -4.877, walk(t) + 1.93, t, 0.832, 0.648, 0.254)
  }
}
function rack(site, x, t) {
  const ring = (a) => pt(x - 0.509 * Math.cos(a), 0.662 + 0.423 * Math.sin(a), t)
  for (let i = 0; i < 6; i++)
    site.beam(0x9d9b90, ring((i * Math.PI) / 6), ring(((i + 1) * Math.PI) / 6), 0.061)
  for (const s of sides) site.beam(0xb8b2a5, pt(x + 0.503 * s, 0.021, t), pt(x + 0.503 * s, 0.691, t), 0.061)
}
function seat(site, t, dir) {
  const plank = (c, u, y, v, b, h, l, light = 1) => site.box(c, u, y + walk(t), v + t, b, h, l, light, 0.119)
  for (const side of sides) {
    plank(0x675447, 0, 0.278, 0.862 * side, 0.775, 0.49, 0.104)
    plank(0x47423a, 0, 0.135, 0.862 * side, 0.909, 0.124, 0.318)
  }
  for (let i = -3; i <= 3; i++) plank(0xb58556, 0.127 * i, 0.497, 0, 0.115, 0.063, 2.132)
  if (dir) {
    plank(wine, 0, 1.717, 0, 0.074, 1.18, 2.366)
    for (const s of sides) plank(cream, 0, 1.242, 1.19 * s, 0.094, 2.454, 0.105)
    for (let i = 0; i < 8; i++) {
      const x = i % 4,
        v = Math.floor(i / 4)
      for (const s of sides) {
        plank(
          [0xf3da94, 0xe8e2d9, 0xd8c4d5, 0xdd9457][(i + (s > 0 ? 1 : 0)) % 4],
          0.048 * s,
          1.438 + v * 0.539,
          -0.831 + 0.55 * x,
          0.019,
          0.479,
          0.429,
        )
        plank(wine, 0.059 * s, 1.553 + v * 0.539, -0.831 + 0.55 * x, 0.012, 0.072, 0.315)
      }
    }
  }
}

export function overhead(scene, works, site, signs) {
  const glass = glazing(scene, works.night, 'Washington Avenue', universityFrame[2], universityFrame[3])
  const frames = works.site('Washington Avenue · painted walkway', ...universityFrame)
  const detail = works.site('Washington Avenue · sash and seats', ...universityFrame)
  const art = campusArt(signs)
  canopy(site)
  for (let i = 0; i <= 68; i++) {
    const start = a + i * bay,
      level = walk(start)
    if (i > 0 && i < 68) {
      frames.box(cream, 0, level + columnHeight * 0.5, start, 0.328, columnHeight, 0.372, 1.25, 0.169)
      detail.box(0x716659, 0, level + 0.105, start, 0.385, 0.21, 0.448, 1, 0.137)
      detail.box(cream, 0, level + 2.636, start, 0.543, 0.211, 0.447, 1, 0.184)
      if (i % 4 === 1) seat(detail, start + bay * 0.5, i % 8 === 1)
    }
    if (i === 68) break
    const end = start + bay,
      mid = (start + end) * 0.5
    for (let j = 0; j < 4; j++) {
      const z = start + j * bay * 0.25
      detail.box(0xaba590, 0, walk(z) + 2.726, z, 3.641, 0.092, 0.052, 1.16, 0.147)
    }
    for (const s of sides) {
      const u = 4.926 * s
      frames.box(maroon, u, level + 1.504, start, 0.199, 3.029, 0.168, 1.08, 0.148)
      const gap = i === 1 || i === 66 || i % 9 === 7
      const stop = gap ? start + 0.4 * bay : end
      const long = (tint, x, y, w, d, gain = 1, glow = 0.126) =>
        frames.beam(tint, pt(x, y, start), pt(x, y, stop), w, d, gain, glow)
      long(maroon, u, 0.565, 0.146, 1.129, 1.06)
      long(wine, u, 0.065, 0.187, 0.131, 0.85)
      long(wine, u, 1.143, 0.222, 0.09, 1.17)
      long(maroon, u, 2.808, 0.144, 0.104)
      if (gap) frames.box(maroon, u, walk(stop) + 1.487, stop, 0.179, 2.986, 0.143, 1, 0.126)
      const pane = (z, h) => onCampus(u, z, walk(z) + h)
      glass.add(pane(start, 1.16), pane(stop, 1.16), pane(stop, 2.84), pane(start, 2.84), start, stop)
      for (let j = 0; j < (gap ? 2 : 5); j++) {
        const t = start + j * bay * 0.2
        if (j) {
          frames.box(maroon, u, walk(t) + 1.961, t, 0.125, 1.666, 0.058, 1, 0.126)
          detail.box(wine, u, walk(t) + 0.58, t, 0.182, 1.073, 0.038, 1, 0.117)
        }
        art(u, t + 0.1 * bay, i * 5 + j, s, bay * 0.2)
      }
      if (s > 0 && (i < 6 || i > 60) && !gap)
        for (let j = 0; j < 3; j++) rack(detail, 5.761, start + 1 + j * 1.784)
      const x = s * 1.58
      frames.box(0x867b6a, x, walk(mid) + 2.716, mid, 0.293, 0.102, 2.515, 1, 0.128)
      frames.box(0xffefd1, x, walk(mid) + 2.665, mid, 0.191, 0.039, 2.423, 1, 1.984)
      detail.box(0x665e52, x, walk(mid) + 2.634, mid, 0.012, 0.019, 2.443, 0.94)
      if (i === 67) frames.box(maroon, u, walk(b) + 1.504, b, 0.2, 3.027, 0.188)
    }
  }
  frames.finish()
  trim(detail, 198)
  glass.finish()
}
