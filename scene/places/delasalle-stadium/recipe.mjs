import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { fencePanels } from '../../library/fence.mjs'
import { fieldPoint, fieldElevation, fieldFrame } from '../../geography/pitch.js'
import { terrainHeight as ground } from '../../geography/heights.mjs'
import { sides } from '../../library/spans.js'
import { plane, rectangle, drum } from '../../library/profiles.js'

const white = 0xdcdedc,
  steel = 0x898c89,
  iron = 0x37393b,
  silver = 0xb5b6b0
function world([u, y, v]) {
  const { x, z } = fieldPoint(u, v)
  return [x, y, z]
}
function level(u, v) {
  const { x, z } = fieldPoint(u, v)
  return ground(x, z)
}
function goal(site, wire, sign) {
  const { beam } = site
  const p = (d, h, v) => [(52 + d) * sign, fieldElevation((52 + d) * sign, v) + 0.061 + h, v]
  for (const s of sides) {
    const v = s * 3.66
    const corner = p(0, 2.44, v),
      brace = p(0.85, 2.44, v),
      back = p(2.29, 0, v)
    beam(white, p(0, 0, v), corner, 0.103)
    beam(white, corner, brace, 0.07)
    beam(steel, brace, back, 0.049)
    beam(white, p(0, 0, v), back, 0.077)
    wire.panel([p(0, 0, v), back, brace, corner].map(world), 1.64, 2.44, 0.122, 0.009, white, 0)
    const flag = p(0, 1.54, s * 25.6)
    beam(white, p(0, 0, s * 25.6), flag, 0.04)
    const pennant = [
      flag,
      p(0.428, 1.49, s * 25.6 + 0.124),
      p(0.308, 1.256, s * 25.6 + 0.073),
      p(0, 1.24, s * 25.6),
    ]
    site.panel(0xe9a629, pennant)
    site.panel(0xe9a629, pennant.reverse())
  }
  for (const [d, h, w] of [
    [0, 2.44, 0.116],
    [0.85, 2.44, 0.067],
    [2.29, 0, 0.075],
  ])
    beam(white, p(d, h, -3.66), p(d, h, 3.66), w)
  let a = [0, 2.44]
  for (const [d, h] of [
    [0.85, 2.44],
    [1.33, 1.59],
    [1.924, 0.611],
    [2.29, 0],
  ]) {
    wire.panel(
      [p(...a, -3.66), p(...a, 3.66), p(d, h, 3.66), p(d, h, -3.66)].map(world),
      7.32,
      Math.hypot(a[0] - d, a[1] - h),
      0.122,
      0.009,
      white,
      0,
    )
    a = [d, h]
  }
}
function standard(site, fine, u, v, top) {
  const { beam, box } = fine
  const y = level(u, v),
    dir = -Math.sign(v)
  drum(site, u, v, 0.416, y - 0.5, y + 0.52, 0x999184, 1, 8)
  drum(site, u, v, 0.199, y + 0.4, top - 10, 0x888b86, 1, 8)
  drum(site, u, v, 0.134, top - 10, top, silver, 1, 8)
  box(0x7e7c76, u, y + 1.28, v - dir * 0.21, 0.48, 1.1, 0.31)
  beam(iron, [u, top - 1.42, v], [u, top - 4.61, v - dir * 1.02], 0.108)
  box(steel, u, top - 4.71, v - dir * 0.62, 1.17, 0.115, 1.165)
  for (const j of sides) {
    box(steel, u + j * 0.55, top - 4.15, v - dir * 1.19, 0.057, 1.18, 0.055)
    box(steel, u, top - 4.15 + j * 0.47, v - dir * 1.19, 1.18, 0.056, 0.06)
  }
  for (let row = 0; row < 2; row++) {
    const h = top - 0.911 * row - 0.27
    site.box(0x666766, u, h, v, 4.32, 0.131, 0.159)
    for (let i = -2; i <= 2; i++) {
      const x = u + i * 0.885 + row * 0.08
      const lamp = (j, r, d) => {
        const a = j * Math.PI * 0.25
        const b = r * Math.sin(a)
        return [x + Math.cos(a) * r, h - d * 0.49 + b * 0.872, v + dir * (d * 0.872 + b * 0.49)]
      }
      for (let i = 0; i < 8; i++) {
        const rim = [
          lamp(i, 0.339, 0.595),
          lamp(i + 1, 0.339, 0.595),
          lamp(i + 1, 0.144, 0.019),
          lamp(i, 0.144, 0.019),
        ]
        const lens = [lamp(i, 0.316, 0.596), lamp(i + 1, 0.316, 0.596), lamp(i, 0.001, 0.596)]
        site.panel(silver, dir < 0 ? rim.reverse() : rim)
        site.panel(white, dir < 0 ? lens.reverse() : lens, 0.97, 0.06)
      }
      box(0x565456, x, h, v - dir * 0.081, 0.231, 0.272, 0.4)
    }
  }
}

function stand(site, fine) {
  const { beam, box } = fine
  const y = 8.82
  const step = 0.238
  const span = 0.534
  const a = -26.17,
    b = 36.42
  const color = 0x884c38
  const center = 1.32
  const sections = [a, -15.48, -3.85, 6.49, 21.18, 30.28, b]
  for (let j = 0; j < 10; j++) {
    const h = y + j * step,
      v = 32.08 + j * span
    site.box(steel, (a + b) / 2, h - 0.053, v, b - a, 0.115, span)
    box(iron, (a + b) / 2, h - 0.123, v + span * 0.44, b - a, 0.17, 0.072)
    for (let i = 0; i < sections.length - 1; i++) {
      if (i === 2 && j > 4) continue
      const l = sections[i] + 0.69,
        r = sections[i + 1] - 0.69
      const tint = i === 2 ? 0xf2bb35 : 0xbcbaba
      box(tint, (l + r) * 0.5, h + 0.387, v + 0.128, r - l, 0.092, 0.318)
      box(i === 2 ? 0xc18b1b : 0x68696a, (l + r) * 0.5, h + 0.214, v + 0.211, r - l, 0.33, 0.082)
    }
  }
  for (let i = 0; i <= 28; i++) {
    const u = a + ((b - a) * i) / 28
    beam(iron, [u, 8.59, 31.78], [u, 11.008, 37.24], 0.131, 0.186)
    for (const v of [31.85, 34.57, 37.04])
      box(0x58595a, u, 8.92 + (v - 32) * 0.449 - 0.71, v, 0.126, 1.27, 0.124)
    box(steel, u, 9.334, 31.67, 0.076, 1.72, 0.073)
    if (Math.abs(u - center) > 5.4) box(iron, u, 11.52, 37.24, 0.073, 1.18, 0.067)
  }
  for (const h of [9.31, 10.14]) box(steel, (a + b) * 0.5, h, 31.67, b - a, 0.067, 0.064)
  for (const u of sections) {
    const rows = Math.abs(u - center) < 6 ? 5 : 10
    const front = 31.82
    for (let j = 0; j < rows; j += 2) {
      const y = 9.74 + step * j
      box(silver, u, y - 0.46, front + j * span, 0.063, 1.04, 0.061)
      beam(silver, [u, y, front + j * span], [u, y + 2 * step, front + (j + 2) * span], 0.063)
    }
  }
  for (const [l, r] of [
    [a, center - 5.33],
    [center + 5.33, b],
  ]) {
    box(iron, (l + r) / 2, 12.069, 37.24, r - l, 0.106, 0.084)
  }
  site.box(color, center, 11.63, 36.79, 10.52, 5.54, 4.54, 0.99, 0, 2.089)
  site.box(0x323232, center, 14.624, 36.76, 10.66, 0.371, 4.87)
  site.box(0x4c4844, center, 14.894, 36.69, 10.83, 0.21, 5.11)
  site.box(iron, center, 12.48, 34.39, 10.44, 0.107, 0.219)
  const front = plane(center, 34.52, 0, -1)
  for (let j = -2; j <= 2; j++) {
    rectangle(site, front, 0x302e2d, j * 2, 13.438, 2.072, 1.926, 0.059)
    rectangle(site, front, 0x6e7981, j * 2, 13.438, 1.892, 1.663, 0.09, 0.895, j === 1 ? 0.17 : 0, -2)
  }
  for (const s of sides) {
    for (let i = 0; i < 6; i++)
      box(iron, center + (i - 2.5) * 2.09, 15.51, 36.73 + s * 2.24, 0.069, 1.1, 0.083)
    box(iron, center, 16.04, 36.73 + s * 2.24, 10.51, 0.077, 0.088)
    box(iron, center + s * 5.22, 16.04, 36.73, 0.082, 0.077, 4.49)
    box(iron, center + s * 5.22, 15.51, 36.73, 0.078, 1.1, 0.082)
    const side = plane(center + s * 5.26, 36.73, s, 0)
    rectangle(site, side, iron, 0, 13.45, 4.34, 1.99, 0.042)
    rectangle(site, side, 0x5a656f, 0, 13.45, 3.95, 1.76, 0.067, 0.96, 0, -2)
  }
}
function fence(fine, wire, a, b, h) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const count = Math.ceil(len / 3.04)
  let last
  for (let i = 0; i <= count; i++) {
    const u = a[0] + ((b[0] - a[0]) * i) / count,
      v = a[1] + ((b[1] - a[1]) * i) / count
    const y = level(u, v)
    const p = [u, y + 0.061, v],
      q = [u, y + h, v]
    fine.box(iron, u, y + h * 0.5, v, 0.082, h + 0.144, 0.082)
    if (last) {
      fine.beam(iron, last.q, q, 0.059)
      wire.panel([last.p, p, q, last.q].map(world), len / count, h, 0.067, 0.004, 0x292f2a)
    }
    last = { p, q }
  }
}
function stadium({ make, landscape, local }) {
  const wire = fencePanels(make, local)
  const site = make.sections()
  const fine = make.sections({ range: 245 })
  for (const s of sides) goal(site, wire, s)
  stand(site, fine)
  for (const [u, v, h] of [
    [-30.74, -38.19, 28.94],
    [34.13, -40.05, 28.75],
    [31.83, 38.52, 29.69],
    [-31.03, 38.79, 29],
  ]) {
    standard(site, fine, u, v, h)
    const { x, z } = fieldPoint(u, v)
    landscape.shade(x, z, 1.86)
  }
  for (let j = -26; j <= 36; j += 3) {
    const { x, z } = fieldPoint(j, 32.98)
    landscape.shade(x, z, 4.19, 1.13)
  }
  for (let i = -4; i <= 4; i++) landscape.clear(fieldPoint(-52, i * 7), fieldPoint(53, i * 7), 5.52)
  landscape.clear(fieldPoint(-25, 35), fieldPoint(37, 35), 4.17)
  fence(fine, wire, [-56.21, -31.13], [55.06, -31.13], 1.52)
  fence(fine, wire, [-56.21, -31.13], [-56.21, 27], 2.46)
  fence(fine, wire, [-56.21, 27], [-32.4, 31.56], 1.43)
  fence(fine, wire, [55.06, -31.13], [55.06, 27], 1.97)
}

function turf(context) {
  pave(context, 'delasalle-stadium')
}

export const site = definePlace({
  id: 'delasalle-stadium', origin: fieldFrame.slice(0, 2), heading: Math.atan2(fieldFrame[2], fieldFrame[3]), floor: fieldElevation(0, 0),
}, { skin: [stadium, turf] })
