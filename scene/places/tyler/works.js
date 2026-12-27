import { M, streetHeight } from './tyler-kit.js'

import { access } from '../../library/letters.js'
import { chainFence } from './central.js'
import { layer, vergeAt } from './pavement.js'
import { tree, shrub, grass, random } from './plants.js'

const timber = 0x5e4d3d

const poles = [
  { x: -170, z: 6.4 }, { x: -118, z: 6.2, can: 1 }, { x: -64.6, z: 6.1, lamp: 1 }, { x: -38.9, z: 5.3, can: 3 }, { x: -4.3, z: 7.6, lamp: 1 }, { x: 42.9, z: 2.9, can: 1, lamp: 1 }, { x: 83, z: 5.7 }, { x: 118, z: 6 },
]

function span(make, a, b, sag, radius, tint = 0x141414) {
  make.tube(M.PLAIN, Array.from({ length: 15 }, (_, i) => {
    const t = i / 14
    return a.map((v, k) => v + (b[k] - v) * t - (k === 1 ? sag * 4 * t * (1 - t) : 0))
  }), radius, tint, 4)
}

export function utilities({ make, light }) {
  const heads = poles.map(({ x, z, can = 0, lamp }) => {
    const y = streetHeight(x, z), top = y + 11.4
    make.tube(M.WOOD, [[x, y - .2, z], [x, top, z]], t => .17 - t * .055, timber, 12, x * 3 & 255)
    for (const h of [10.9, 9.9]) {
      make.box(M.WOOD, x - .06, x + .06, y + h - .06, y + h + .06, z - 1.2, z + 1.2, timber, 5)
      for (const s of [-1, 1]) make.beam(M.STEEL, [x + .07, y + h - .62, z], [x + .07, y + h, z + s * .72], .03, .008, 0x7b7d79, 3, undefined, 30)
      for (const s of [-1.05, -.45, .45, 1.05]) {
        make.tube(M.PLAIN, [[x, y + h + .06, z + s], [x, y + h + .2, z + s]], t => t < .5 ? .045 : .035, 0x6a3a28, 8)
      }
    }
    for (let i = 0; i < can; i++) {
      const a = can > 1 ? (i - 1) * 1.15 : 0, u = x + Math.sin(a) * .5, v = z + Math.cos(a) * .5
      make.drum(M.STEEL, u, y + 8.1, y + 9.15, v, .24, 0x9a9f9b, 14, 5, 25)
      for (let k = 0; k < 6; k++) make.box(M.STEEL, u + Math.sin(k) * .24 - .012, u + Math.sin(k) * .24 + .012, y + 8.2, y + 9, v + Math.cos(k) * .24 - .012, v + Math.cos(k) * .24 + .012, 0x858a87, 3, 25)
      make.tube(M.PLAIN, [[u, y + 9.15, v], [u, y + 9.4, v]], .035, 0x6a3a28, 7)
      make.tube(M.PLAIN, [[u, y + 9.4, v], [x, y + 9.96, z + .45]], .008, 0x151515, 4)
    }
    make.tube(M.STEEL, [[x + .17, y + .1, z], [x + .15, y + 3.2, z]], .045, 0x7f827e, 7, 3, 20)
    make.box(M.PLAIN, x + .1, x + .3, y + 1.5, y + 1.9, z - .12, z + .12, 0x8b8f8c)
    for (let i = 0; i < 5; i++) make.box(M.PLAIN, x - .09 + i * .035, x - .07 + i * .035, y + 1.35 + i * .17, y + 1.43 + i * .17, z + .165, z + .172, i % 2 ? 0xd9d4c5 : 0xc9b684)
    if (lamp) {
      make.tube(M.STEEL, [[x, y + 7.6, z], [x, y + 8.25, z + 1], [x, y + 8.5, z + 2.3]], .035, 0x9ea19e, 8, 3, 15)
      make.box(M.STEEL, x - .13, x + .13, y + 8.42, y + 8.56, z + 2.2, z + 2.95, 0x8d918e, 4, 15)
      make.box(M.GLOW, x - .1, x + .1, y + 8.395, y + 8.42, z + 2.35, z + 2.85, 0xffd59a, 1, 60, 85)
      light.lamp([x, y + 8.3, z + 2.7], 0xffbf7a, 230, 31, [0, -1, .15], -.1)
    }
    return { x, y, z }
  })
  for (let i = 0; i < heads.length - 1; i++) {
    const a = heads[i], b = heads[i + 1], length = b.x - a.x
    for (const h of [11.12, 10.12]) for (const s of [-1.05, -.45, .45, 1.05]) span(make, [a.x, a.y + h, a.z + s], [b.x, b.y + h, b.z + s], length * .012, .009)
    span(make, [a.x, a.y + 7.3, a.z + .18], [b.x, b.y + 7.3, b.z + .18], length * .02, .028)
    span(make, [a.x, a.y + 6.9, a.z + .18], [b.x, b.y + 6.9, b.z + .18], length * .022, .02)
  }
  const drops = [[3, [-38.9, 22.7, .1]], [3, [-46.8, 20, .12]], [4, [-1.3, 21.8, .1]], [4, [10.5, 22.6, .1]], [2, [-80, 22.6, .1]], [1, [-104, 26, .1]], [5, [36, 19.2, .1]], [4, [.7, 17.2, 26]]]
  for (const [i, end] of drops) {
    const p = heads[i]
    for (const s of [0, .12]) span(make, [p.x, p.y + 8 + s, p.z], [end[0], end[1] + s, end[2]], .35, .012)
  }
  const wood = streetHeight(2.1, 26.5)
  make.tube(M.WOOD, [[2.1, wood - .2, 26.5], [2.1, wood + 10.6, 26.5]], t => .16 - t * .05, timber, 12, 44)
  span(make, [heads[4].x, heads[4].y + 9.9, heads[4].z], [2.1, wood + 10.4, 26.5], .5, .01)
  span(make, [heads[4].x, heads[4].y + 7.3, heads[4].z], [2.1, wood + 7.4, 26.5], .6, .024)
}

function plate({ make, letters }, x, z, y, toward, width, height, tint, lines) {
  const [nx, nz] = toward, right = [nz, 0, -nx]
  const p = (a, b, d) => [x + right[0] * a + nx * d, y + b, z + right[2] * a + nz * d]
  const w = width / 2, h = height / 2
  make.face(M.PLAIN, [p(-w, -h, .035), p(w, -h, .035), p(w, h, .035), p(-w, h, .035)], tint)
  make.face(M.PLAIN, [p(w, -h, .03), p(-w, -h, .03), p(-w, h, .03), p(w, h, .03)], 0x8f928f)
  for (const [text, dy, w2, h2, ink] of lines) letters.write(text, p(0, dy, .04), right, [0, 1, 0], w2, h2, ink)
}

export function signs(kit) {
  const { make } = kit
  const post = (x, z, height = 2.5) => {
    const y = streetHeight(x, z)
    make.box(M.STEEL, x - .028, x + .028, y - .1, y + height, z - .015, z + .015, 0x6d756f, 3, 25)
    return y
  }
  for (const [x, z] of [[-46.9, -84.1], [-46.9, -81.5], [-46.9, -76.2]]) {
    const y = post(x, z, 2.1)
    plate(kit, x, z, y + 1.75, [1, 0], .31, .46, 0x1f4f9c, [['RESERVED', .15, .25, .05, 0xffffff], [access, -.03, .2, .22, 0xffffff]])
  }
  for (const x of [-36, 10.9]) {
    const y = post(x, 2, 2.1)
    plate(kit, x, 2, y + 1.75, [0, 1], .31, .46, 0x1f4f9c, [['RESERVED', .15, .25, .05, 0xffffff], [access, -.03, .2, .22, 0xffffff]])
  }
  for (const [x, z] of [[-3.6, 20.2], [19.4, 23.6]]) {
    const y = post(x, z, 3.1)
    plate(kit, x, z, y + 2.95, [0, -1], .95, .22, 0x1c6040, [['Tyler St NE', 0, .78, .12, 0xffffff]])
    plate(kit, x, z, y + 2.68, [1, 0], .95, .22, 0x1c6040, [['13th Av NE', 0, .78, .12, 0xffffff]])
  }
  for (const x of [-46.1, -31.8, -27.4, -10, 13.4, 18.7]) {
    const y = streetHeight(x, 2)
    make.drum(M.STEEL, x, y - .1, y + 1.05, 2, .035, 0xd8ab1c, 8, 3, 25)
    plate(kit, x, 2, y + 1.3, [0, 1], .32, .46, 0xe9ece6, [['VISITOR', .13, .24, .07, 0x1d6b4a], ['PARKING', .01, .24, .07, 0x1d6b4a], ['ONLY', -.11, .16, .07, 0x1d6b4a]])
  }
  const y = post(1.2, 24.2, 2.6)
  const ring = Array.from({ length: 8 }, (_, i) => [1.2 + Math.cos(i * Math.PI / 4 + Math.PI / 8) * .4, y + 2.25 + Math.sin(i * Math.PI / 4 + Math.PI / 8) * .4, 24.16])
  make.face(M.PLAIN, ring.slice().reverse(), 0xb3242a)
  kit.letters.write('STOP', [1.2, y + 2.25, 24.15], [-1, 0, 0], [0, 1, 0], .56, .22, 0xffffff)
  const parking = streetHeight(.7, -30) + 2.1
  plate(kit, .02, -21.4, parking, [1, 0], .46, .62, 0xf0ede4, [['CROWN', .19, .34, .09, 0x1c1c1c], ['CENTER', .07, .34, .09, 0x1c1c1c], ['PARKING', -.07, .34, .07, 0x9b2b22], ['ONLY', -.18, .22, .07, 0x9b2b22]])
}

const railStart = [-216, -26], railEnd = [-96, -160]
export function tracks({ make }) {
  const dx = railEnd[0] - railStart[0], dz = railEnd[1] - railStart[1], length = Math.hypot(dx, dz)
  const ux = dx / length, uz = dz / length, nx = -uz, nz = ux
  const at = (s, d) => [railStart[0] + ux * s + nx * d, railStart[1] + uz * s + nz * d]
  const pen = layer(make)
  const ground = s => streetHeight(...at(s, 0)) + .12
  for (let s = 0; s < length; s += 6) {
    const e = Math.min(length, s + 6)
    const section = [[-6.4, 0], [-4.4, .42], [4.4, .42], [6.4, 0]]
    for (let i = 0; i < 3; i++) {
      const [d0, h0] = section[i], [d1, h1] = section[i + 1]
      const p = (s, d, h) => { const [x, z] = at(s, d); return [x, ground(s) + h, z] }
      make.face(M.BALLAST, [p(s, d0, h0), p(s, d1, h1), p(e, d1, h1), p(e, d0, h0)].reverse(), 0x86807a, 9, 0, 0, [0, 1, 0])
    }
    for (const c of [-2.2, 2.2]) for (const g of [-.74, .74]) {
      const [x0, z0] = at(s, c + g), [x1, z1] = at(e, c + g)
      make.beam(M.STEEL, [x0, ground(s) + .6, z0], [x1, ground(e) + .6, z1], .07, .15, 0x7b6a5d, 4, undefined, 45)
    }
  }
  for (let s = .4; s < length; s += .62) for (const c of [-2.2, 2.2]) {
    const [x, z] = at(s, c), y = ground(s) + .44
    make.beam(M.WOOD, [x - nx * 1.3, y, z - nz * 1.3], [x + nx * 1.3, y, z + nz * 1.3], .22, .16, 0x54483d, s * 9 & 255)
  }
  const roll = random(91)
  for (let s = 2; s < length; s += 3.4) {
    const [x, z] = at(s, 9 + roll() * 5)
    grass(make, x, streetHeight(x, z), z, .8 + roll() * .5, s * 7 | 0, 0x9a8f52, 14)
  }
}

export function rearFence({ make }) {
  const path = []
  for (let z = -156; z <= -20; z += 6) path.push([vergeAt(z) + .6, z])
  chainFence(make, path, 1.85)
  chainFence(make, [[47.6, -121.4], [95.4, -121.4], [95.4, -91.6], [47.6, -91.6], [47.6, -121.4]], 1.5)
}

export function wildEdge({ make }) {
  const roll = random(17)
  for (let i = 0; i < 44; i++) {
    const t = i / 44 + roll() * .03, side = i % 3 ? 15 + roll() * 9 : -12 - roll() * 10
    const dx = railEnd[0] - railStart[0], dz = railEnd[1] - railStart[1], l = Math.hypot(dx, dz)
    const x = railStart[0] + dx * t - dz / l * side, z = railStart[1] + dz * t + dx / l * side
    if (x > -180 && z > -36) continue
    if (i % 4 === 1) for (let k = 0; k < 4; k++) shrub(make, x + roll() * 5, streetHeight(x, z), z + roll() * 5, 1 + roll(), i * 40 + k, undefined, 26)
    else tree(make, x, z, 8 + roll() * 8, .9, 900 + i, { stems: i % 2 ? 1 : 2, density: .8 })
  }
  for (const [x, z, h] of [[88, -12, 11], [94, -28, 10], [90, -44, 12], [97, -58, 9], [62, -99, 9], [15, -108, 12], [21, -112, 10], [-6, 21.3, 6.5]]) tree(make, x, z, h, .9, Math.round(x * 11 + z), { density: 1 })
}

export function lawns({ make }) {
  const pen = layer(make)
  pen.area(M.TURF, 84.5, 99, -66, -1, 0x66703c, .03, 9)
  pen.area(M.TURF, 48, 95, -121, -92, 0x66703c, .03, 10)
  pen.area(M.TURF, -200, -186, -100, -60, 0x7c7646, .02, 11)
  const roll = random(5)
  for (let i = 0; i < 46; i++) {
    const x = 98.6 + roll() * .8, z = -65 + i * 1.4
    make.ball(M.STONE, x, streetHeight(x, z) + .12, z, .28 + roll() * .2, 0x9c9282, i * 5, 40)
  }
}
