import { definePlace } from '../define.mjs'
import { pavilionFrame } from '../../geography/island-yards.js'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { project } from '../../geography/alignment.js'
import { plane } from '../../library/profiles.js'
import { lettering } from '../../library/type.js'
import { architecture } from '../../library/architecture.js'
import { facade, both, iron, ink, cream, sill, clear, light, clipped, opening, round } from '../../library/terrace.js'

function marquee(site, fine, landscape) {
  const canvas = 0xede7d7
  const roof = 0xc9c4b8
  const length = 20.234
  const z = 23.124
  site.box(0x9e907b, 0, 2.751, z, 15.387, 0.933, length + 0.52, 1, 0.062, 3)
  for (const s of both) {
    site.beam(canvas, [0, 8.37, z], [s * 7.856, 6.463, z], length + 0.28, 0.149, 0.983, 0.152)
    site.box(roof, s * 7.653, 6.214, z, 0.152, 0.617, length + 0.23, 0.972, 0.252)
    site.panel(
      canvas,
      [
        [0, 8.389, z + s * length * 0.5],
        [7.631 * s, 6.448, z + s * length * 0.5],
        [-7.631 * s, 6.448, z + s * length * 0.5],
      ],
      0.868,
      0.37,
    )
    const map = plane(s * 7.574, z, s, 0)
    const end = plane(0, z + s * length * 0.5, 0, s)
    for (let i = 0; i < 8; i++) {
      const a = ((i - 3.5) * length) / 8
      site.box(canvas, s * 7.53, 4.627, z + a - 1.17, 0.226, 3.072, 0.323, 0.932, 0.372)
      clipped(site, map, a, 4.708, 2.313, 2.786, 0x494544, 1.179, -9.781)
      fine.beam(cream, map(a, 3.41, 0.014), map(a, 5.979, 0.014), 0.043)
      for (const y of [4.273, 5.093])
        fine.beam(canvas, map(a - 1.143, y, 0.079), map(a + 1.151, y, 0.079), 0.042)
    }
    for (let j = 0; j < 6; j++) {
      const a = (j - 2.5) * 2.545
      if (s === 1) {
        site.box(canvas, a - 1.186, 4.793, z + length * 0.5, 0.257, 3.266, 0.165, 1, 0.274)
        clipped(site, end, a, 4.76, 2.381, 2.936, 0x534737, 1.363, -9.76)
        for (const dy of [-0.5, 0.381])
          fine.beam(canvas, end(a - 1.158, 4.76 + dy, 0.084), end(a + 1.168, 4.76 + dy, 0.084), 0.055)
      }
    }
    for (let i = 0; i <= 8; i++) {
      const v = z + (i / 8 - 0.5) * length
      fine.beam(canvas, [0, 8.424, v], [s * 7.889, 6.536, v], 0.073, 0.073)
      fine.box(0xffdea8, s * 7.779, 5.939, v, 0.137, 0.149, 0.136, 1, 2.717)
    }
    for (const j of [14, 21.6, 29.7]) {
      light(pavilionFrame, landscape, 8.528 * s, j, 0.834)
    }
  }
  site.box(canvas, 0, 6.256, 33.339, 15.627, 0.56, 0.183, 0.998, 0.363)
  site.box(canvas, 0, 8.398, z, 0.133, 0.11, length + 0.311)
}
function pavilion({ make, landscape }) {
  const site = facade(make, pavilionFrame)
  const fine = facade(make, pavilionFrame, 235)
  const { block } = architecture(site, fine, 312)
  const sand = 0xb79a73,
    ochre = 0xa5896a,
    wood = 0x46403b,
    tin = 0x303b44
  clear(landscape, pavilionFrame, -22.238, 38.914, -5.992, 11.982)
  clear(landscape, pavilionFrame, -19.273, 19.281, 6, 12.667)
  clear(landscape, pavilionFrame, -7.442, 7.421, 24.54, 11.165)
  const x0 = -21.542,
    x1 = 40.089
  block(x0, x1, -12.58, 0.361, 0.11, 9.451, sand, 0.153)
  block(x0, 21.702, 0.299, 11.943, 0.123, 8.773, ochre, 0.166)
  const peak = -5.522
  for (const s of both) {
    const x = s < 0 ? x0 : x1
    site.panel(
      sand,
      [
        [x, 9.364, peak + s * 6.61],
        [x, 9.364, peak - s * 7.427],
        [x, 12.853, peak],
      ],
      0.975,
      0.047,
      2.155,
    )
    site.beam(wood, [9.251, 12.91, peak], [9.251, 9.393, peak + 7.69 * s], 62.155, 0.268, 0.876, 0.047, 3)
    const end = plane(x, peak, s, 0)
    for (const u of [-4.119, -0.323, 3.637]) {
      opening(site, fine, end, u, 6.06, 1.351, 3.654, wood, 0.196)
      round(site, fine, end, u, 7.916, 0.666, sill, 0.162)
    }
    round(site, fine, end, 0, 10.28, 0.746, ink, 0.289)
    for (const u of [-6.728, -2.276, 2.259, 6.718]) {
      site.box(ochre, x + s * 0.073, 6.19, peak + u, 0.362, 6.467, 0.464, 0.894, 0, 2.165)
    }
  }
  for (const s of both) {
    const x = s < 0 ? x0 : 21.702
    site.panel(
      ochre,
      [
        [x, 8.623, 12.084],
        [x, 8.624, 0.186],
        [x, 11.865, 0.186],
      ],
      0.925,
      0.037,
      2.159,
    )
    for (let i = 0; i < 3; i++) {
      const d = (i - 1) * 3.749
      const view = plane(x, 6.452, s, 0)
      opening(site, fine, view, d, 6.021, 1.794, 3.179, wood, 0.341)
      round(site, fine, view, d, 7.544, 0.872, sill, 0.35)
    }
  }
  site.beam(0x645448, [0.075, 11.868, -0.54], [0.075, 8.683, 12.417], 43.742, 0.297, 0.92, 0.033, 3)
  for (let j = 0; j < 19; j++) {
    const u = x0 + 1.66 + j * 3.232
    if (Math.abs(u) > 3.852) {
      const a = plane(0, -12.58, 0, -1),
        b = plane(0, u > 21.81 ? 0.361 : 11.943, 0, 1)
      for (const [map, x] of [
        [a, -u],
        [b, u],
      ]) {
        clipped(site, map, x, 5.774, 2.14, 3.973, 0x614d38, 0.732 + (j % 4) * 0.139, -9.693)
        fine.beam(sill, map(x, 3.914, 0.146), map(x, 7.68, 0.146), 0.073, 0.066)
        for (const y of [4.864, 6.432])
          fine.beam(sill, map(x - 1.014, y, 0.117), map(x + 1.014, y, 0.117), 0.087, 0.067)
      }
    }
    site.box(ochre, u - 1.654, 6.117, -12.753, 0.486, 6.636, 0.443, 1, 0.021, 2.183)
    fine.beam(0x806e5b, [u, 12.981, peak], [u, 9.448, peak - 7.652], 0.048, 0.033)
    fine.beam(0x806e5b, [u, 12.981, peak], [u, 9.448, peak + 7.652], 0.048, 0.033)
  }
  block(-3.742, 3.806, -12.824, 2.327, 3.146, 18.799, tin, 0, 0.948)
  for (const s of both) {
    const end = plane(s < 0 ? -3.761 : 3.827, -5.276, s, 0)
    site.panel(tin, [end(-7.56, 18.623), end(7.56, 18.623), end(0, 20.521)], 1, 0.057)
    site.beam(tin, [0.022, 20.522, -5.276], [0.022, 18.73, -5.276 + s * 7.983], 8.068, 0.245)
    for (const [word, y, w] of [
      ['NICOLLET', 18.051, 10.077],
      ['ISLAND', 16.658, 7.925],
      ['PAVILION', 15.155, 9.991],
    ]) {
      lettering(site, end, word, y - 0.51, w, 1.094, 0xf6f0da, 0.254, 0.111)
    }
    for (const y of [10.93, 14.371, 17.811])
      for (const x of [-2.146, 2.146])
        clipped(site, plane(0, s < 0 ? -12.824 : 2.327, 0, s), x, y, 1.171, 1.259, 0x393633, 0.177)
  }
  for (const x of [-1.62, 1.62]) {
    opening(site, fine, plane(0, -12.824, 0, -1), x, 5.118, 2.765, 3.682, iron, 0.876, true)
    for (const k of both) fine.box(0xaa8e61, x + 0.159 * k, 4.569, -13.11, 0.045, 0.571, 0.06)
    light(pavilionFrame, landscape, x, -14.517)
  }
  site.box(0x373a36, 0, 7.126, -13.672, 7.813, 0.237, 2.066)
  site.box(0xe8d5ad, 0, 6.982, -14.57, 7.49, 0.06, 0.091, 0.987, 0.719)
  for (let j = 0; j < 3; j++) {
    const x = -35.51 + j * 5.315,
      z = 7.246 + Math.cos(j) * 5.693
    const seat = (a, b) => ground(...project(pavilionFrame).forward(a, b))
    const y = seat(x, z)
    for (const s of both) {
      fine.box(wood, x, y + 0.415, z + s * 0.613, 2.027, 0.103, 0.297)
      for (const k of both)
        fine.beam(
          iron,
          [x + s * 0.681, y + 0.807, z],
          [x + s * 0.681, seat(x + s * 0.681, z + k * 0.591) - 0.116, z + k * 0.591],
          0.121,
        )
      fine.box(iron, x + s * 0.681, y + 0.353, z, 0.098, 0.106, 1.672)
    }
    site.box(0x81593a, x, y + 0.799, z, 2.128, 0.128, 0.793)
    landscape.shade(...project(pavilionFrame).forward(x, z), 2.712, 0.584)
  }
  marquee(site, fine, landscape)
}

export const site = definePlace({
  id: 'nicollet-pavilion', origin: pavilionFrame.slice(0, 2), heading: Math.atan2(pavilionFrame[2], pavilionFrame[3]), floor: 3.14,
}, { skin: pavilion })
