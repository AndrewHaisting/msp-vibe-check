import { sides } from './spans.js'

export const lime = 0xc4ac8c,
  wet = 0x64584b,
  cap = 0xddd0b6,
  pipe = 0x989995,
  rail = 0xe9bd4e,
  steel = 0x45505a

export function fence({ box }, a, b, y, t, tint = pipe) {
  for (const h of [0.56, 1.09]) box(tint, (a + b) / 2, y + h, t, b - a, 0.066, 0.068)
  for (let u = a; u < b; u += 2.54) box(tint, u, y + 0.56, t, 0.079, 1.12, 0.079)
}

export function lantern({ beam, lamp, box }, x, y, z, dir) {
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

export function lock(site, u, t, head, tail, { twin = false, exposedWall } = {}) {
  const { box, beam, lamp } = site
  const top = head + 2.1,
    base = tail - 2
  const walls = twin ? [t - 12.2, t + 12.2, t + 39.6] : [t - 12.2, t + 12.2]
  for (const [index, z] of walls.entries()) {
    const outer = index === walls.length - 1
    const a = u - 55,
      b = u + 141,
      h = top - base
    const coping = () => box(cap, (a + b) / 2, top - 0.21, z, b - a, 0.42, 7.58)
    if (index === exposedWall) coping()
    box(0x9b8b77, (a + b) / 2, top - h / 2, z, b - a, h, 7.32, 0.82, 0, 1.13)
    if (index !== exposedWall) coping()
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
