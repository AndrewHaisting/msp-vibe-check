import { sides } from './spans.js'

const lime = 0xc4ac8c,
  wet = 0x64584b,
  cap = 0xddd0b6,
  pipe = 0x989995,
  rail = 0xe9bd4e,
  steel = 0x45505a

function fence({ box }, a, b, y, t, tint = pipe) {
  for (const h of [0.56, 1.09]) box(tint, (a + b) / 2, y + h, t, b - a, 0.066, 0.068)
  for (let u = a; u < b; u += 2.54) box(tint, u, y + 0.56, t, 0.079, 1.12, 0.079)
}
function lantern({ beam, lamp, box }, x, y, z, dir) {
  box(pipe, x, y + 2.98, z, 0.13, 6, 0.13)
  beam(pipe, [x, y + 5.14, z], [x, y + 6.22, z + dir * 1.1], 0.09)
  beam(pipe, [x, y + 6, z], [x, y + 6.22, z + dir * 1.6], 0.09)
  box(steel, x, y + 6.2, z + dir * 1.52, 0.48, 0.15, 0.73)
  lamp(x, y + 6.05, z + dir * 1.52, 0xffc678, 0.37, 11)
}
function control(site, x, t, y) {
  const { box, lamp } = site
  box(0x967059, x, y + 2, t, 15, 4.2, 6.4, 1, 0, 0.3)
  box(cap, x, y + 4.18, t, 16.69, 0.51, 7.25)
  box(0x354552, x, y + 5.57, t, 16.48, 2.47, 7.09, 0.9, 0.76)
  for (const side of sides) {
    for (let j = -8; j <= 8; j += 2) box(cap, x + j, y + 5.57, t + side * 3.58, 0.18, 2.54, 0.19)
    for (let j = -7; j <= 7; j += 2)
      box(0xf7cb8a, x + j, y + 6.25, t + side * 3.56, 1.72, 0.6, 0.04, 0.28, 1.32)
    for (let j = -3; j <= 3; j += 2) box(cap, x + side * 8.27, y + 5.57, t + j, 0.19, 2.54, 0.16)
    box(steel, x + side * 7.54, y + 1.31, t, 0.08, 2.59, 1.54)
    lamp(x + side * 7.66, y + 2.95, t)
  }
  box(cap, x, y + 6.97, t, 17.12, 0.43, 7.83)
  for (const h of [9, 12]) box(pipe, x + h - 11, y + 7 + h / 2, t, 0.063, h, 0.063)
}

// Local X is downstream, local Z toward the lock wall on river right.
function lock(site, u, t, head, tail, twin = false) {
  const { box, beam, lamp } = site
  const top = head + 2.1,
    base = tail - 2
  const walls = twin ? [t - 12.2, t + 12.2, t + 39.6] : [t - 12.2, t + 12.2]
  for (const [index, z] of walls.entries()) {
    const outer = index === walls.length - 1
    const a = u - 55,
      b = u + 141,
      h = top - base
    box(0x9b8b77, (a + b) / 2, top - h / 2, z, b - a, h, 7.32, 0.82, 0, 1.13)
    box(cap, (a + b) / 2, top - 0.21, z, b - a, 0.42, 7.58)
    for (const side of sides) {
      fence(site, a, b, top, z + 3.25 * side)
      for (let x = u - 49; x < b; x += 12.19) {
        box(wet, x, top - h / 2, z + 3.68 * side, 0.17, h, 0.065)
        box(steel, x, top + 0.13, z + 2.56 * side, 0.52, 0.28, 0.48)
      }
    }
    for (let x = a + 8; x < b; x += 32) lantern(site, x, top, z, outer ? -1 : 1)
    for (let x = u + 16; x < u + 121; x += 39) {
      const edge = z + (outer ? -3.78 : 3.78)
      for (const d of sides) box(rail, x + 0.35 * d, top - h / 2 + 0.34, edge, 0.075, h + 0.68, 0.1)
      for (let y = tail; y < top; y += 0.37) box(rail, x, y, edge, 0.73, 0.059, 0.07)
    }
    if (!index) {
      box(lime, b + 34, tail + 1.3, z, 69, 5, 6.4, 0.76, 0, 1.1)
      box(rail, b + 68, tail + 1.15, z, 2.8, 5.4, 6.64, 0.85)
      lamp(b + 68, tail + 4.2, z, 0xff3022, 0.49)
    }
  }
  for (let i = 0; i < walls.length - 1; i++)
    for (const x of [u, u + (twin ? 133 : 122)]) {
      const center = t + 27.4 * i
      for (const s of sides) {
        const z = center + s * (i === 1 && s === -1 ? 11.56 : 8.62)
        for (let y = tail - 1; y < top - 0.48; y += 1.57) {
          beam(steel, [x, y, z], [x - 2.75, y, center], 1.06, 1.59)
          beam(0x869194, [x + 0.49, y + 0.71, z], [x - 2.26, y + 0.71, center], 0.18, 0.19)
        }
        box(0x9e9a87, x, top - 0.6, z, 1.48, 2.31, 0.84)
        fence(site, x - 3.45, x + 4, top, z + s * 0.37, rail)
      }
    }
  control(site, u + 55, walls.at(-1) + 0.27, top)
}

function upper(site) {
  const { box, beam, lamp, finish } = site
  lock(site, 17, 102.5, 0, -15.93)
  box(lime, -108, -2.57, 90.3, 168.9, 8.08, 6.85, 0.9, 0, 1.04)
  box(cap, -108, 1.4, 90.3, 168.9, 0.29, 7.04)
  fence(site, -192, -38, 1.54, 87.42)
  for (let u = -175; u < -40; u += 30) lantern(site, u, 1.54, 91, 1)
  box(0xa39480, -108, -2.73, 114.7, 168, 8.72, 4.67, 0.85, 0, 0.91)
  for (const side of sides) {
    const t = side * 65.9
    box(0x978976, 8, -10.4, t, 74, 16.2, 3.3, 0.72, 0, 0.72)
    box(lime, 3, -2.41, t, 64, 0.49, 3.57)
    box(wet, -44, -5.7, t, 55, 7.28, 3.01)
    fence(site, -66, 34, -2.13, t)
    for (let x = -52; x <= 34; x += 21) lamp(x, -1.53, t, 0xffba61, 0.29, 4)
    beam(lime, [35, -3, t], [60, -13.5, t], 3.15, 2.21)
    box(wet, 58, -15.33, t, 36, 4.93, 3.19)
  }
  box(lime, -38, -8.61, 78, 131, 18.7, 21.5, 0.97, 0, 0.71)
  box(0x696754, -38, 0.86, 78, 131, 0.57, 21.6)
  for (let i = -97; i < 25; i += 7) box(cap, i, 1.12, 68.7, 5.8, 0.96, 2.68)
  // Intake side and the stepped buildings at the head of Hennepin Island.
  box(0x938573, -9, -7.1, -96, 81, 16.64, 58.45, 0.88, 0, 0.94)
  box(0x626844, -10, 1.2, -96, 82, 0.51, 58)
  box(0x967254, -22, 5.76, -112, 27, 9.25, 19, 1, 0, 0.31)
  box(0x575552, -22, 10.51, -112, 28, 0.52, 19.8)
  for (let t = -119; t <= -104; t += 3.16) box(0x6c8491, -8.42, 6, t, 0.13, 5.7, 1.86, 1, 1.4)
  // Standing wave downstream of the apron, breaking around low blocks.
  for (let i = 0; i < 43; i++) {
    box(wet, 44.5, -16.34, -63 + 3 * i, 3.11, 1.45, 1.58)
  }
  finish()
}

function lower(site) {
  const { box, beam, lamp, finish } = site
  const pool = -15.93,
    tail = -21.03
  lock(site, -74, 62.4, pool, tail)
  for (let i = 0; i < 5; i++) {
    const t = -33 + i * 20.95
    box(lime, 0, -15.02, t, 9.3, 16.17, 3.73, 0.95, 0, 1.25)
    box(0xad9c85, 6.3, -18.2, t, 10.38, 8.37, 4.13)
    box(cap, 0.2, -6.78, t, 9.88, 0.68, 4.1)
    box(steel, 0, -6.37, t, 8.04, 0.17, 3.04)
    for (const s of sides) {
      for (const d of sides) box(0x473c33, 4.68 * s, -8.75, t + d * 0.81, 0.12, 2.27, 0.39)
      box(0x6f6256, 4.78 * s, -12.08, t, 1.1, 0.27, 4.67)
      lamp(s * 4.99, -10.05, t, 0xffbd69, 0.38, 10)
    }
    if (i === 3) {
      box(lime, 15.9, -18.45, t, 31.9, 8.94, 3.74, 0.84, 0, 1.23)
      for (const side of sides) fence(site, 5, 31.4, -13.96, t + 1.45 * side)
    }
    if (i === 4) continue
    const mid = t + 10.475
    box(0x74392c, 4, -15.46, mid, 2.31, 3.39, 17.32)
    for (const y of [-14.06, -16.79]) box(0x622e21, 5.47, y, mid, 0.54, 0.37, 17.24)
    for (let j = 0; j < 8; j++)
      beam(
        0xac7651,
        [5.6, j % 2 ? -14.06 : -16.79, t + 1.9 + j * 2.14],
        [5.6, j % 2 ? -16.79 : -14.06, t + 4.04 + j * 2.14],
        0.24,
      )
  }
  box(steel, -2.52, -10.14, 8.9, 3.47, 0.91, 98)
  for (const u of [-4, -1]) {
    for (const y of [-9.12, -8.63]) box(pipe, u, y, 8.9, 0.103, 0.09, 98)
    for (let t = -40; t < 58; t += 2.2) box(pipe, u, -9.15, t, 0.08, 1.13, 0.09)
  }
  box(0x74725c, -2, -9.05, 18, 3.91, 1.32, 8)
  box(rail, -2, -8.22, 18, 3.74, 0.17, 8.4)
  finish()
}

function ford(site) {
  const { box, beam, lamp, finish } = site
  const head = -22.03,
    tail = -30.53
  lock(site, 8, 111, head, tail, true)
  box(0x898170, 0, -25.78, 92, 22, 11.9, 18, 0.96, 0, 0.9)
  box(lime, 0, -17.34, 92, 5.2, 5.43, 5.36)
  lamp(0, -14.5, 92, 0xff4a2e)
  for (let j = 0; j < 62; j++) {
    const t = -85 + j * 2.77
    box(0x5f5140, 18, tail - 0.28, t, 2.41, 1.15, 1.79)
    box(0x90806c, 36, tail - 0.4, t, 2.25, 1.46, 2.86)
  }
  // Ford powerhouse. Recess tall window bays between brick pilasters.
  const x = 2,
    t = -110,
    y = -7.82
  box(0x8c775c, x, -27.8, t, 29, 12.28, 52, 0.92, 0, 1.18)
  box(0xd8b37f, x, -14.94, t, 24, 14.68, 50, 0.88, 0, 0.31)
  box(0xe5d1ad, x, y, t, 25, 0.82, 51)
  box(0xb1a288, x, -20.63, t, 25.9, 1.24, 51.8)
  for (const side of sides) {
    for (let i = 0; i < 10; i++) {
      const z = t - 22.5 + 5 * i
      box(0x473d34, x + 12.06 * side, -14.5, z, 0.16, 8.68, 3.36)
      for (let k = 0; k < 3; k++)
        box(0xf3af5c, x + 12.17 * side, -17.42 + k * 2.79, z, 0.11, 2.42, 3.01, 0.065, 0.41 + (i % 3) * 0.28)
      box(0xe4cba3, x + 12.31 * side, -14.13, z - 2.24, 0.76, 11.35, 0.92)
      box(lime, x + 12.28 * side, -18.97, z, 1, 0.41, 3.57)
    }
    for (let j = -8; j <= 8; j += 4) {
      box(0x504640, x + j, -14.72, t + 25.18 * side, 2.56, 7.95, 0.41)
      for (let k = 0; k < 3; k++)
        box(0xfcbd78, x + j, -17.2 + k * 2.51, t + 25.44 * side, 2.27, 2.21, 0.14, 0.049, 0.69)
    }
    // Standing seams, shortened along the hips.
    for (let i = -51; i <= 51; i++) {
      const v = i * 0.5,
        h = Math.min(13, 25.85 - Math.abs(v))
      beam(
        0xac4930,
        [x + side * 13, y + 0.37, t + v],
        [x + side * (13 - h), y + 0.37 + h * 0.371, t + v],
        0.523,
        0.27,
        0.89 + 0.065 * Math.cos(i * 4.7),
      )
    }
    for (let i = -25; i <= 25; i++) {
      const u = i * 0.5,
        h = 13 - Math.abs(u)
      beam(
        0x9a432f,
        [x + u, y + 0.37, t + side * 25.85],
        [x + u, y + 0.37 + h * 0.371, t + side * (25.85 - h)],
        0.53,
        0.31,
      )
    }
    for (const d of sides)
      beam(0x923120, [x + side * 13, y + 0.52, t + d * 25.82], [x, y + 5.36, t + d * 12.82], 0.34, 0.29)
  }
  box(0x9c3b28, x, y + 5.28, t, 0.42, 0.34, 26.1)
  for (let j = 0; j < 6; j++) box(0x292a27, x + 14.6, -28.95, t - 20 + j * 8, 0.41, 5.8, 6.6)
  box(lime, x + 17.1, -25.91, t, 6.03, 0.91, 52)
  for (let j = -24; j <= 24; j += 8) lantern(site, x + 18.7, -25.45, t + j, 1)
  finish()
}

export function locks({ site }) {
  upper(site('St Anthony apron', 611.4, -153.7, 0.529, 0.849))
  lower(site('Lower gates', 1300, -666.6, 0.781, 0.625))
  ford(site('Ford powerhouse', 9263, -126, -0.404, 0.915))
}
