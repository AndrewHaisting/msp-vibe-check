import { definePlace } from '../define.mjs'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { museumFrame, toBluff, plazaPoint, fromPlaza } from '../../geography/museum-site.js'
import { terraceGrade } from '../../geography/campus.js'
import { stainless } from '../../library/cladding.mjs'
import { folds } from './folds.js'
import { orient } from '../../library/craft.js'
import { plane, rectangle } from '../../library/profiles.js'
import { architecture } from '../../library/architecture.js'
import { signFrame, lettering } from '../../library/ink.js'

const brick = 0xaa5032,
  steel = 0x999992,
  rim = 0x545050
function campusWalls(site, fine) {
  const { block, cap } = architecture(site, fine, 126)
  block(-6.72, 34.01, -36.8, -3.67, -2.91, 10.86, 0xa9a195, 1)
  block(0.02, 35.1, -50.61, -0.16, 3.27, 19.17, brick, 0.087)
  block(2.14, 36.78, -43.27, -37.8, 3.08, 18.82, brick, 0.087)
  block(-3.62, 10.11, -52.11, -18.7, 2.86, 21.3, 0x9f402b, 0.088)
  cap(-3.62, 10.11, -52.11, -18.7, 21.35)
  block(4.77, 36.71, -55.48, -46.79, 3.61, 18.695, 0xae573a, 0.089)
  block(10.49, 31.21, -65.602, -49.41, 6.15, 18.513, brick, 0.088)
  cap(10.49, 31.21, -65.602, -49.41, 18.59)
  cap(1.15, 35.06, -50.53, -0.23, 19.18)
  for (const [u, z, w, d, y] of [
    [16.24, -18.712, 13.066, 33.36, 24.48],
    [15.172, -43.751, 8.98, 12.81, 19.95],
    [30.406, -40.727, 8.72, 7.64, 22.83],
    [30.91, -21.964, 7.21, 13.1, 22.6],
    [9.496, -7.26, 14.56, 10.71, 21.33],
    [24.775, -4.456, 16.69, 9.718, 21.35],
  ]) {
    site.box(0xbaafa2, u, (y + 18.64) / 2, z, w, y - 18.64, d, 1, 0, 4)
    cap(u - w * 0.5, u + w * 0.5, z - d * 0.5, z + d * 0.5, y, 0x9c9689, 0xc9c4ba)
    for (const s of [-1, 1]) {
      site.box(rim, u + s * w * 0.294, y + 0.31, z, 1.54, 0.49, d * 0.64)
      site.box(0xcbcac4, u + s * w * 0.294, y + 0.594, z, 1.37, 0.126, d * 0.64)
    }
  }
  for (const [x, z, r, top] of [
    [34.39, -45.57, -0.464, 18.774],
    [35.49, -55.743, -0.014, 19.273],
    [27.586, -61.955, 0.638, 18.948],
  ]) {
    const wing = orient(site, x, z, Math.sin(r), Math.cos(r))
    wing.box(0xb75735, 0, (top + 10.164) * 0.5, 0, 17.11, top - 10.164, 9.44, 1.063, 0, 2.084)
    wing.box(0x8e8678, 0, 10.03, 0, 17.16, 0.298, 9.51, 0.82)
    wing.box(0xa59a8e, 0, top + 0.07, 0, 16.951, 0.145, 9.15, 0.94)
    wing.box(0xb6aa9f, 1.21, 7.353, 0, 5.34, 5.167, 4.26, 0.854, 0, 3)
    for (const s of [-1, 1]) wing.box(steel, 0, top + 0.155, s * 4.65, 17.15, 0.295, 0.17)
  }
  for (const [x, z, r] of [
    [31.5, -58.35, -0.32],
    [36.84, -57.8, 0.83],
  ]) {
    const roof = orient(site, x, z, Math.sin(r), Math.cos(r))
    const profile = (t) =>
      [
        [-3.48, 18.46, t],
        [3.48, 18.46, t],
        [3.48, 23.93 - 0.201 * t, t],
        [-3.48, 23.93 - 0.201 * t, t],
      ].map(roof.turn)
    site.loft(brick, [profile(-6), profile(6)], 1.05, 0, 2.089)
    site.panel(0xb6aea5, [
      roof.turn([-3.57, 25.198, -6.08]),
      roof.turn([-3.57, 22.76, 6.08]),
      roof.turn([3.57, 22.76, 6.08]),
      roof.turn([3.57, 25.198, -6.08]),
    ])
  }
  for (const v of [-3.65, -9.69, -21.53, -23.3, -40.5])
    site.box(rim, 35.114, 4.09, v, 0.143, 4.86, 1.46, 0.88)
}
function canopies(site, fine, skin) {
  const arches = [
    [-12.91, 7.063, 9.67, 16.91, 4.92, -0.235, 1.4],
    [-23.92, 6.57, 11.676, 16.96, 5.092, 0.179, -1.67],
    [-37.75, 9.77, 12.464, 15.682, 6.54, 0.26, 1.42],
  ]
  for (const [v, r, depth, base, rise, slip, skew] of arches) {
    const entry = v > -17
    const at = (u, t, dy = 0) => {
      const a = (u - 0.5) * 2,
        theta = a * 1.388
      return [
        1.183 - depth * t + skew * t * (1 - a * a),
        base + Math.cos(theta) * rise + slip * (a * r) + 0.753 * (1 - t) + dy,
        v + r * Math.sin(theta) + slip * (1.31 * t + 2.69) * t,
      ]
    }
    skin.surface(26, 3, (u, t) => at(u, t), 1.104)
    for (const u of [0, 1]) skin.surface(6, 1, (t, j) => at(u, t, -0.253 * j), 0.58)
    skin.surface(26, 1, (u, j) => at(u, 1, -0.243 * j), 0.73)
    for (const u of [0.09, 0.293, 0.52, 0.72, 0.928]) {
      const root = at(u, 0.13, -0.35),
        end = at(u, 0.919, -0.27)
      site.beam(steel, root, end, 0.211, 0.374, 1.228)
      site.beam(
        steel,
        [entry ? -0.09 : -3.564, entry ? 17.061 : 15.593, root[2]],
        at(u, 0.748, -0.33),
        0.196,
        0.221,
      )
      fine.beam(rim, at(u, 0.5, -0.33), at(u, 0.499, -0.58), 0.108)
      fine.box(0xffd492, ...at(u, 0.498, -0.618), 0.315, 0.061, 0.313, 0.791, 2.29)
    }
    for (const t of [0.344, 0.89])
      for (let j = 0; j < 16; j++)
        site.beam(0xb9b4aa, at(j / 16, t, -0.253), at((j + 1) / 16, t, -0.253), 0.219, 0.226, 0.959)
    if (!entry)
      for (const s of [-1, 1])
        site.beam(steel, [-8.45, 10.71, v - 3.17], at(0.33 + 0.23 * s, 0.85, -0.343), 0.236)
  }
  const high = (x, z) => terraceGrade(...plazaPoint(x, z))
  function flank(path, out) {
    for (let i = 1; i < path.length; i++) {
      const [u, v] = path[i - 1],
        [x, z] = path[i]
      const y = high(u, v),
        h = high(x, z)
      site.beam(0xb8b1a2, [u, y + 0.438, v], [x, h + 0.438, z], 0.314, 1.307, 1, 0.074, 3)
      site.beam(0xd1cbc1, [u, y + 1.108, v], [x, h + 1.108, z], 0.417, 0.079)
      skin.panel(
        [u, y - 2.114, v + out * 0.222],
        [x, h - 2.114, z + out * 0.222],
        [x, h + 1.093, z + out * 0.222],
        [u, y + 1.093, v + out * 0.222],
      )
      fine.box(rim, u, y + 0.708, v - out * 0.161, 0.39, 0.169, 0.108)
      fine.box(0xffde95, u, y + 0.709, v - out * 0.192, 0.285, 0.082, 0.07, 0.82, 0.889)
    }
  }
  flank([fromPlaza([19.96, -154.51]), [-7, -3.86], [-3.79, -1.55], [2.44, 0.92]], 1)
  flank([fromPlaza([20.81, -165.24]), [-7, -18.43], [-3.79, -20], [2.44, -21]], -1)
  skin.wall([-8.955, -19.16], [-8.827, -47.51], 8.127, 12.017, 0.986)
  skin.wall([-8.827, -47.51], [-3.599, -47.51], 8.127, 12.017, 0.83)
  skin.wall([-8.955, -19.16], [-3.68, -19.18], 8.127, 10.97, 0.88)
  site.box(0xb3a799, -6.161, 10.49, -32.547, 5.212, 0.659, 29.73, 0.825, 0, 3)
  for (let j = 0; j < 4; j++)
    site.box(0x998d82, -8.192, 5.223, -22.877 - j * 7.219, 0.72, 10.121, 0.89, 0.83, 0, 3)
}
function entry(site, fine, skin, signs) {
  const place = signFrame(...museumFrame)
  const oak = 0x91603c,
    bronze = 0x714938,
    u = -1.749
  const frame = plane(u, -12.9, -1, 0)
  skin.wall([-0.017, -19.521], [-0.017, 1.82], 10.79, 21.267, 1.08)
  skin.wall([-3.65, -18.714], [-0.01, -18.714], 11.2, 21.3, 0.881)
  skin.panel([-0.017, 21.267, 1.82], [-0.017, 21.267, -19.521], [6.97, 22.1, -19.521], [6.97, 22.1, 1.82])
  skin.wall([0.014, 0.03], [10.26, 0.059], 9.412, 22.072)
  skin.wall([-0.755, -8.744], [-0.755, 0.001], 11.1, 15.473)
  skin.surface(13, 1, (s, t) => [-0.761 + 1.762 * s * s, 10.98 + t * 10.42, -1.41 + 6.32 * s], 0.921)
  const cornice = 0xb6b1a7
  site.box(0x474039, -0.916, 13.593, -12.9, 1.62, 5.661, 9.447, 1.034)
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 1.139
    rectangle(site, frame, 0x656462, x, 14.611, 1.143, 2.415, 0, 1.1, 0.221, -6)
    rectangle(site, frame, 0x585953, x, 12.072, 1.151, 2.625, 0.01, 1, 0.339, -6)
    fine.beam(oak, frame(x - 0.546, 10.773, 0.08), frame(x - 0.546, 15.932, 0.08), 0.158, 0.11)
    if (i >= 2 && i <= 5) {
      fine.beam(oak, frame(x + 0.454, 10.845, 0.073), frame(x + 0.454, 13.393, 0.073), 0.09, 0.089)
      fine.beam(oak, frame(x - 0.498, 11.021, 0.09), frame(x + 0.491, 11.021, 0.09), 0.128, 0.235)
      fine.beam(cornice, frame(x + 0.361, 11.775, 0.171), frame(x + 0.361, 12.368, 0.171), 0.067, 0.071)
      place(
        signs.stamp('doors-wam', 178, 68, (ctx, w, h) =>
          lettering(ctx, 'WAM', w / 2, h / 2, w - 7, h - 9, '#fff', 900),
        ),
        frame(x - 0.064, 11.964, 0.112),
        0.666,
        0.216,
        -1,
        0,
        0.241,
      )
    }
  }
  for (const y of [10.817, 13.406, 15.912])
    fine.beam(oak, frame(-4.61, y, 0.09), frame(4.602, y, 0.09), 0.184, 0.128)
  site.box(bronze, u - 0.19, 16.041, -12.893, 0.307, 0.32, 9.328, 1.29, 0.148)
  place(
    signs.stamp('weisman', 1172, 52, (ctx, w, h) =>
      lettering(
        ctx,
        'F R E D E R I C K    R .    W E I S M A N    A R T    M U S E U M',
        w / 2,
        h / 2,
        w - 45,
        h - 17,
        '#ffedca',
        500,
      ),
    ),
    frame(0, 16.031, 0.358),
    9.17,
    0.296,
    -1,
    0,
    0.727,
  )
  for (let i = 0; i < 3; i++) {
    fine.box(0xf9dfac, -2.121, 16.43, -16.6 + i * 3.58, 0.33, 0.092, 0.226, 0.96, 1.78)
    fine.box(rim, -1.904, 16.527, -16.6 + i * 3.58, 0.653, 0.094, 0.068)
  }
  const x = -3.11,
    z = -9.162
  for (const s of [-1, 1]) {
    fine.beam(oak, [x - 0.356, 10.883, z + 0.432 * s], [x + 0.687, 12.161, z + 0.432 * s], 0.064)
    fine.beam(oak, [x + 0.734, 10.883, z + 0.432 * s], [x - 0.006, 12.216, z + 0.432 * s], 0.063)
  }
  fine.box(0x19211f, x - 0.119, 11.584, z, 0.13, 1.032, 0.873)
  place(
    signs.stamp('wam-welcome', 236, 282, (c, w, h) => {
      c.fillStyle = '#b42820'
      c.fillRect(0, 0, w, h)
      lettering(c, 'WAM', 116, 61, 186, 51, '#ffefc8', 900)
      lettering(c, 'Come in', 116, 151, 182, 37, '#ffefc8', 500)
      lettering(c, 'Free admission', 116, 228, 186, 16, '#ffefc8', 600)
    }),
    [x - 0.192, 11.584, z],
    0.819,
    0.985,
    -1,
    0,
    0.16,
  )
}
function garage(site, fine, signs, landscape) {
  const place = signFrame(...museumFrame)
  site.box(0xaeaa9f, 0.381, 2.66, -1.877, 14.746, 10.731, 3.63, 0.754, 0, 3)
  site.box(0xb9afa1, 3.92, 6.585, -1.125, 21.783, 2.62, 3, 0.72, 0, 3)
  site.box(0xb9aba1, 14.13, 1.37, 3.351, 10.76, 8.73, 7.52, 0.73, 0, 3)
  for (const s of [-1, 1]) {
    const x = -1.319 + s * 2.211
    site.box(0x252527, x, -0.566, 0.023, 3.697, 3.026, 0.394, 0.47, 0.253)
    site.box(0x696966, x, 1.176, 0.225, 4.19, 0.469, 0.521)
    for (let j = 0; j < 12; j++)
      fine.box(s === -1 ? 0x777677 : 0x151619, x, 0.826 - j * 0.237, 0.242, 3.619, 0.218, 0.043, 0.96, 0.136)
    for (const r of [-1, 1]) fine.box(0xe7ad35, x + 1.979 * r, -1.56, 0.892, 0.105, 1.191, 0.105, 1.19, 0.085)
  }
  place(
    signs.stamp('wam-garage', 365, 49, (c, w, h) =>
      lettering(c, 'W E I S M A N   P A R K I N G', w / 2, h / 2, w - 26, h - 11, '#fcf8dd'),
    ),
    [-1.316, 1.204, 0.498],
    5.198,
    0.335,
    0,
    1,
    0.42,
  )
  site.box(0x8d8073, 6.672, 1.488, -0.04, 7.239, 6.966, 0.358, 0.828, 0, 3)
  const entry = plane(6.42, 0.16, 0, 1)
  rectangle(site, entry, 0x543222, 0, -0.714, 2.254, 2.832, 0.048, 0.978, 0.144)
  for (const s of [-1, 1]) {
    rectangle(site, entry, 0x45545b, s * 0.538, -0.526, 0.799, 1.897, 0.068, 1.13, 0.342, -6)
    fine.beam(steel, entry(s * 0.107, -1.33, 0.141), entry(s * 0.107, -0.628, 0.141), 0.052)
  }
  for (const [x, z] of [
    [-5.41, 8.43],
    [3.43, 9.03],
    [5.981, 8.22],
    [8.91, 8.61],
  ]) {
    const floor = ground(...toBluff(x, z))
    fine.box(0xe0a543, x, floor + 0.642, z, 0.138, 1.342, 0.138)
    fine.box(0xffe3ab, x, floor + 1.117, z, 0.149, 0.145, 0.148, 1, 0.11)
  }
  for (const [u, v, h, w] of [
    [10.44, 19.96, 10.81, 9.84],
    [39.041, -18.9, 7.405, 4.66],
    [40.104, -25.44, 6.51, 5.78],
    [40.019, -33.79, 7.1, 4.83],
  ]) {
    const [x, z] = toBluff(u, v)
    landscape.tree(x, ground(x, z) - 0.16, z, h, w / h, false)
    landscape.shade(x, z, w * 0.761, 0.735)
  }
  const p = (u, v) => {
    const [x, z] = toBluff(u, v)
    return { x, z }
  }
  landscape.clear(p(11, -43), p(18, 2), 18.8)
  for (let j = 0; j < 4; j++) {
    const [x, z] = toBluff(12, 2 + j * 2.973)
    landscape.shade(x, z, 7.47, 0.525)
  }
  landscape.pool(...toBluff(-1, 1))
}
function weisman({ make, landscape, signs }) {
  const site = make.sections()
  const fine = make.sections({ range: 189 })
  const skin = stainless(make)
  campusWalls(site, fine)
  folds(site, fine, skin)
  canopies(site, fine, skin)
  entry(site, fine, skin, signs)
  garage(site, fine, signs, landscape)
}

export const site = definePlace({
  plantingOrder: 16, hold: 1.94,
  id: 'weisman', origin: museumFrame.slice(0, 2), heading: Math.atan2(museumFrame[2], museumFrame[3]), floor: 10.86,
}, { skin: weisman })
