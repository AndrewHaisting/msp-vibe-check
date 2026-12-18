import { route, span } from './works.js'

// Plan from the approach curve and pier returns. The offset between the
// mapped path and class 17 is about 1.5 m here. Stations run west to east.
const piers = [
  [699.8, -11.4],
  [710.4, -17],
  [724.6, -24.5],
  [738.6, -32.3],
  [752.9, -41.6],
  [772.8, -56.9],
  [792.2, -74.4],
  [809.9, -93.7],
  [825.8, -114.3],
  [839.8, -136.4],
  [853.8, -163],
  [873.9, -219.7],
  [883.6, -249.1],
  [893.7, -279.5],
  [904.2, -310.8],
  [913.4, -338.3],
  [921.6, -363],
  [929.8, -387.6],
  [938.4, -413.2],
  [946.6, -437.9],
  [955.2, -463.5],
  [963.7, -489.1],
  [972.2, -514.8],
  [980.4, -539.4],
  [987, -559.4],
]

const coping = 0xd1b99a,
  limestone = 0xb69a77,
  granite = 0x877365,
  steel = 0x874134
const blocks = [0xd3b58a, 0xc6a77c, 0xcaab81, 0xba926a, 0xc09c74]

function vault(section, i, { profile, box }) {
  const length = section.length,
    mid = length / 2
  const radius = mid - (i < 4 ? 1.25 : 1.7)
  const rise = i <= 3 ? (i === 2 ? 2.2 : 4.6) : Math.min(radius, 12.6)
  const spring = -1.02 - rise
  const ring = i < 4 ? 0.62 : 1.04
  const edge = radius + ring
  const count = i < 4 ? 9 : 17
  function point(j, extra) {
    const angle = (Math.PI * j) / count
    return [mid - (radius + extra) * Math.cos(angle), spring + (rise + extra) * Math.sin(angle)]
  }
  for (let j = 0; j < count; j++) {
    const a = point(j, ring),
      b = point(j + 1, ring)
    profile(section, blocks[(i + j * 3) % 5], -4.12, 4.12, [point(j, 0), point(j + 1, 0), b, a])
    profile(section, limestone, -4.01, 4.01, [a, b, [b[0], 0.67], [a[0], 0.67]])
  }
  for (const [a, b, c, d] of [
    [0, mid - edge, 0, mid - radius],
    [mid + edge, length, mid + radius, length],
  ]) {
    box(section, limestone, a, b, spring, 0.67, -4.01, 4.01)
    box(section, limestone, c, d, spring - 0.85, spring, -4.21, 4.21)
    box(section, granite, c, d, -19, spring - 0.85, -4.09, 4.09)
    box(section, 0x6c635c, c - 0.32, d + 0.32, -19, Math.min(-4.5, spring - 1.6), -4.55, 4.55)
  }
}

function truss(section, { box, beam }) {
  // Ten panels. The lower chord clears the lower pool by about 7.8 m.
  const step = section.length / 10
  for (const side of [-5.48, 5.48]) {
    for (const [a, b, h] of [
      [0, 10, 0.2],
      [1, 9, -7.7],
    ]) {
      box(section, steel, a * step, b * step, h - 0.29, h + 0.29, side - 0.33, side + 0.33)
    }
    for (let i = 0; i < 10; i++) {
      const high = i % 2 === 0
      beam(
        section,
        steel,
        i * step,
        high ? 0.22 : -7.7,
        (i + 1) * step,
        high ? -7.7 : 0.22,
        side,
        0.41,
        0.46,
      )
      if (i) beam(section, steel, i * step, -7.7, i * step, 0.22, side, 0.25, 0.29)
    }
  }
  for (let i = 1; i < 10; i++) {
    const x = step * i
    box(section, steel, x - 0.18, x + 0.18, -7.89, -7.54, -5.5, 5.5)
  }
  for (const x of [0, section.length]) {
    box(section, limestone, x - 1.1, x + 1.1, -18, 0.7, -6, 6)
    box(section, coping, x - 1.23, x + 1.23, -0.9, -0.18, -6.2, 6.2)
  }
}

export function stoneArch(g) {
  const { box, beam } = g
  route(piers, (section, i) => {
    const l = section.length
    const deck = i <= 2 ? 1.52 : 1.19
    const half = i === 10 ? 5.8 : 4.24
    if (i === 0 || i === 23) box(section, limestone, 0, l, -18, 0.67, -4, 4)
    else if (i === 10) truss(section, g)
    else vault(section, i, g)
    box(section, coping, 0, l, 0.55, deck, -half, half)
    box(section, 0x796c63, 0, l, deck, deck + 0.06, -3.52, 3.52)
    for (const edge of [-3.84, 3.84]) {
      box(section, steel, 0, l, deck + 0.97, deck + 1.43, edge - 0.1, edge + 0.1)
      box(section, 0x874f44, 0, l, deck, deck + 0.56, edge - 0.1, edge + 0.1)
      const n = Math.ceil(l / 3.7)
      for (let j = 0; j < n; j++)
        beam(section, steel, (l * j) / n, deck, (l * j) / n, deck + 1.44, edge, 0.13)
    }
    const count = i === 10 ? 3 : 1
    for (let k = 0; k < count; k++) {
      const u = (l * (k + 0.5)) / count
      for (const side of [-1, 1]) {
        const w = side * 3.5
        beam(section, steel, u, deck, u, deck + 4.1, w, 0.145)
        box(
          section,
          steel,
          u - 0.1,
          u + 0.1,
          deck + 4,
          deck + 4.19,
          Math.min(w, 0.76 * w),
          Math.max(w, 0.76 * w),
        )
        box(
          section,
          0xc5b99e,
          u - 0.25,
          u + 0.25,
          deck + 3.61,
          deck + 4.03,
          0.76 * w - 0.25,
          0.76 * w + 0.25,
          4.5,
        )
      }
    }
  })
}

export function upperLock({ box, beam, face: gFace }) {
  const reach = span([668.9, -67.4], [802.8, -154.1])
  const wall = 0x978b7b,
    granite = 0x665d52,
    edge = 0xc9bcaa,
    gate = 0x514f46
  const part = (s, t, y, h, a, b, mat = wall) => box(reach, mat, s, t, y, h, a, b)
  for (const sign of [-1, 1]) {
    const inside = sign * 8.54
    for (const [s, t, w] of [
      [-15, 19, 12],
      [19, 56, 8],
      [56, 116, 3.4],
      [116, 167, 7],
    ]) {
      const outside = inside + w * sign
      const a = Math.min(inside, outside),
        b = Math.max(inside, outside)
      part(s, t, -17, 0.75, a, b)
      part(s, t, 0.75, 1.12, a - 0.16, b + 0.16, edge)
    }
    for (const s of [0, 12, 129, 144, 157]) {
      const w = inside + 4 * sign
      part(s - 2, s + 2, 1.12, 4.2, w - 1.7, w + 1.7, granite)
      part(s - 2.3, s + 2.3, 4.2, 4.43, w - 2, w + 2, edge)
    }
    for (let s = 0; s < 162; s += 17) {
      const w = inside + sign * 1.5
      beam(reach, granite, s, 1.1, s, 6, w, 0.15)
      box(reach, 0xb2a384, s - 0.27, s + 0.27, 5.9, 6.45, w - 0.27, w + 0.27, 3)
    }
  }
  part(12, 15, -16.8, 1.06, -8.6, 8.6, gate)
  for (let h = -14; h < 2; h += 2) part(15, 15.7, h - 0.2, h + 0.2, -8.6, 8.6, granite)
  part(159.7, 162, -16.5, 1.03, -8.6, 8.6, gate)
  part(160, 162.2, 1.03, 1.5, -8.6, 8.6, edge)
  part(77, 95, 1.3, 6.7, 10, 19, 0xa78564)
  part(77, 95, 4.24, 5.97, 9.84, 19.16, 0x4e5a66)
  part(76, 96, 6.7, 7.18, 9.4, 19.6, 0xbda680)
  // Guard wall and the line of guide cells upstream of the chamber.
  const approach = span([459, 21], [640, -64.5])
  function cell(s, w, r) {
    const point = (j, y, d) =>
      approach.at(s + d * Math.cos((j * Math.PI) / 6), y, w + d * Math.sin((j * Math.PI) / 6))
    for (let j = 0; j < 12; j++) {
      gFace(granite, point(j, -2, r), point(j, 1.2, r), point(j + 1, 1.2, r), point(j + 1, -2, r))
      gFace(
        edge,
        point(j, 1.2, r),
        point(j, 1.82, r + 0.12),
        point(j + 1, 1.82, r + 0.12),
        point(j + 1, 1.2, r),
      )
      gFace(
        wall,
        point(j, 1.82, r + 0.12),
        point(j, 1.82, 0),
        point(j + 1, 1.82, 0),
        point(j + 1, 1.82, r + 0.12),
      )
    }
  }
  for (const s of [32, 62, 92, 122, 152, 166, 181]) cell(s, -9 + Math.max(0, s - 152) * 0.2, 4.06)
  box(approach, wall, 0, 30, -3, 1.43, -12, 14)
  box(approach, edge, -0.4, 30.4, 1.43, 1.77, -12.25, 14.25)
  box(approach, 0x696456, 19, 29, 1.77, 3.25, 5, 12)
  box(approach, 0xaf9d83, 18.8, 29.2, 3.25, 3.45, 4.8, 12.2)
  box(approach, granite, 1, 14, 1.77, 3.16, 1, 4)
  box(approach, wall, 11, 19, 1.77, 4.06, -10, -7)
  box(approach, granite, 25, 152, 0.36, 0.68, -9.5, -8.5)
  box(approach, granite, 152, 155, 0.2, 0.42, -9, 0)
  box(approach, wall, 188, 218, -4, 1.12, -2.37, 2.37)
  const divider = span([812, -173], [964, -270])
  box(divider, 0x746a5a, 0, divider.length, -18, -14.81, -2.5, 2.5)
  box(divider, 0xab9c87, 0, divider.length, -14.81, -14.43, -2.65, 2.65)
  for (let s = 5; s < divider.length; s += 12)
    box(divider, granite, s - 0.49, s + 0.49, -16, -14.24, -2.8, 2.8)
  const crest = span([577.6, -208], [646.7, -97.1])
  box(crest, 0x747166, 0, crest.length, -5, -2.39, 0.1, 1.25)
}
