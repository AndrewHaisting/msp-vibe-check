import { M, plane, slab, wall, coping, wallPack, hvac, bollard, streetHeight } from './tyler-kit.js'
import { planter, bench } from './shed.js'
import { tree, shrub, grass } from './plants.js'
import { layer } from './pavement.js'

const coal = 0x17191b

export function lotLight({ make, light }) {
  const x = -18, z = -68.75, y = streetHeight(x, z)
  make.tube(M.CONCRETE, [[x, y - .2, z], [x, y + .95, z]], .34, 0xe0ad10, 20, 3, 45)
  make.disk(M.CONCRETE, [x, y + .95, z], .34, 0xe0ad10, 20, 3, 1, 45)
  make.box(M.STEEL, x - .19, x + .19, y + .95, y + .98, z - .19, z + .19, 0x4a4b49, 3, 30)
  make.tube(M.STEEL, [[x, y + .98, z], [x, y + 9.4, z]], t => .085 - t * .025, 0x56524a, 12, 3, 40)
  make.box(M.PLAIN, x - .05, x + .05, y + 1.5, y + 1.72, z + .06, z + .1, 0x2d2c2a)
  for (const s of [-1, 1]) {
    make.tube(M.STEEL, [[x, y + 9.2, z], [x + s * .55, y + 9.32, z]], .03, 0x56524a, 8, 3, 30)
    make.box(M.PLAIN, x + s * .85 - .33, x + s * .85 + .33, y + 9.24, y + 9.4, z - .18, z + .18, 0x4b4843)
    make.box(M.GLOW, x + s * .85 - .28, x + s * .85 + .28, y + 9.215, y + 9.24, z - .14, z + .14, 0xffe2b4, 1, 60, 90)
    light.lamp([x + s * 1.2, y + 9.1, z], 0xffc98a, 330, 38, [s * .12, -1, 0], -.15)
  }
}

export function planting({ make }) {
  const rows = [[-48.2, -44.6], [-43.8, -38.3], [-38.1, -33.7], [-32, -27.5], [-27.3, -22.7], [-22.5, -18.3], [-16.5, -11.4], [-11.2, -6.4]]
  let seed = 10
  for (const [a, b] of rows) {
    const top = planter(make, Math.max(a, -46.6), b, -43.5, -42.45, .78)
    for (let x = Math.max(a, -46.6) + .3; x < b - .2; x += .46) {
      seed++
      const tall = seed % 5 === 0
      grass(make, x, top, -42.97 + Math.sin(seed * 3) * .25, tall ? 1.15 : .7, seed, tall ? 0xb39f62 : 0x7f8a48, 26)
      if (seed % 3 === 0) shrub(make, x + .1, top - .05, -42.95, .27, seed)
      for (let i = 0; i < 3; i++) {
        const n = seed * 3 + i
        const root = [x + .16 * (i - 1), top, -42.74 + Math.sin(n * 2.7) * .15]
        make.plant(seed % 4 ? 'susan' : 'oxeye', root, .55 + .28 * Math.abs(Math.sin(n * .75)), n, { yaw: Math.sin(n) * .95 })
      }
    }
  }
  const pen = layer(make)
  for (const [a, b] of [[-46.7, -33.7], [-31.8, -24], [-20.2, -18.1]]) {
    pen.area(M.BALLAST, a, b, -39, -38.1, 0x8d8a80, .02, 5)
    for (const z of [-39.05, -38.05]) pen.area(M.CORTEN, a, b, z - .02, z + .02, 0x7a4326, .03, 5)
    for (let x = a + .4; x < b; x += .7) {
      seed++
      grass(make, x, streetHeight(x, -38.5), -38.55 + Math.sin(seed * 5) * .22, .62 + (seed % 4) * .1, seed, seed % 2 ? 0x8f8f4e : 0xa8955a, 22)
    }
  }
  pen.area(M.BALLAST, -31.4, -20.9, -34.8, -32.7, 0x9b978c, .02, 6)
  for (let i = 0; i < 9; i++) shrub(make, -30.6 + i * 1.15, streetHeight(-26, -34), -33.7 + Math.sin(i * 4) * .4, .42 + (i % 3) * .1, 300 + i)
  const curb = [[-28.5, -42.2, -28.1, -40.5], [-28.5, -40.6, -17, -40.2], [-17.4, -40.6, -17, -37.3]]
  for (const [x0, z0, x1, z1] of curb) {
    const y = streetHeight((x0 + x1) / 2, (z0 + z1) / 2)
    make.box(M.CONCRETE, x0, x1, y - .2, y + .46, z0, z1, 0xc5beb0, 5, 25)
  }
  for (const x of [-43, -39.8]) cistern(make, x, -40.6)
  planter(make, 8.7, 9.7, -54.3, -47.5, .7)
  for (let i = 0; i < 14; i++) grass(make, 9.2, streetHeight(9.2, -48) + .55, -54 + i * .48, .8, 500 + i, i % 2 ? 0x9c9253 : 0x77853f, 24)
  for (const [x, z] of [[-34.5, -36], [-24, -37.2], [-13, -40]]) bench(make, x, z)
  for (const [z0, z1] of [[-15.5, -10.5], [-23.5, -18.5], [-34, -26.5]]) {
    for (let z = z0 + .5; z < z1 - .3; z += .62) for (const x of [-60.6, -59.5, -58.4]) {
      seed++
      if (seed % 3) grass(make, x + Math.sin(seed) * .25, streetHeight(x, z) + .64, z, .55 + (seed % 5) * .09, seed, seed % 2 ? 0x76824a : 0x9c9253, 22)
      else shrub(make, x, streetHeight(x, z) + .6, z, .36, seed, undefined, 11)
    }
  }
  for (const [x, z, h, s] of [[-54.6, -40.8, 6.8, 1], [-52.3, -46.4, 8.2, 2], [-54.2, -51, 7.4, 3], [-52.6, -60.6, 7.8, 4], [-53.6, -66, 6.6, 5], [-52.4, -71.4, 7.6, 6]]) {
    pen.area(M.BALLAST, x - 1, x + 1, z - 1, z + 1, 0x6d6355, .015, 7)
    for (const [p, q, r, t] of [[-1.05, 1.05, -1.05, -.98], [-1.05, 1.05, .98, 1.05], [-1.05, -.98, -1.05, 1.05], [.98, 1.05, -1.05, 1.05]]) pen.area(M.CORTEN, x + p, x + q, z + r, z + t, 0x7a4326, .03, 5)
    tree(make, x, z, h, .72, s * 77, { stems: 3, bark: 0xc9c2b2, palette: [0x7d8f3e, 0x93a04a, 0x6c8238], density: .8 })
  }
  for (const [x, z] of [[-61.2, -2.4], [-59, -3.1], [-56.8, -2.2], [-60.8, -7.6], [-50.4, -40.5], [-59.6, -48], [-59.8, -58], [-50.2, -55], [-59.6, -68]]) {
    const seed = Math.round(x * 13 + z * 7)
    if (x === -50.4 || x === -50.2) make.plant('amur', [x, streetHeight(x, z) + .9, z], 3.1, seed, { width: .88 })
    else tree(make, x, z, 3.1, .7, seed, { base: streetHeight(x, z) + .9, stems: 2 })
  }
}

function cistern(make, x, z) {
  const y = streetHeight(x, z), tint = 0xa9b9ad
  for (const s of [-.7, .7]) {
    make.box(M.CONCRETE, x + s - .16, x + s + .16, y - .1, y + .4, z - .62, z + .62, 0x99907f, 4, 50)
  }
  const half = 1.12
  make.tube(M.RIBBED, [[x - half - .22, y + 1.08, z], [x - half - .12, y + 1.08, z], [x - half, y + 1.08, z], [x + half, y + 1.08, z], [x + half + .12, y + 1.08, z], [x + half + .22, y + 1.08, z]], t => t < .05 || t > .95 ? .12 : t < .25 || t > .75 ? .5 : .72, tint, 24, 4, 18, 20)
  make.drum(M.STEEL, x, y + 1.75, y + 1.92, z, .2, 0x5a625e, 12, 3, 20)
  make.tube(M.STEEL, [[x + 1.2, y + .72, z], [x + 1.45, y + .72, z], [x + 1.45, y + .3, z]], .035, 0x9c6a35, 8, 3, 20)
}

export function alley({ make, light }) {
  const steel = { columns: 3, rows: [.66], frame: coal, room: 0, lit: 40, depth: .2, sill: M.STONE }
  const side = []
  for (let i = 0; i < 7; i++) {
    const u = -75.4 + i * 5.7
    if (i === 2 || i === 5) side.push({ u, y: 14.4, w: 3.1, h: 3.3, fill: M.RIBBED, fillTint: i === 2 ? 0x6b7376 : 0x8f8f86, fillWear: 40, frame: 0x3b4042, seed: 4 + i })
    else side.push({ ...steel, u, y: 16, w: 3.4, h: 2.2, seed: 500 + i })
  }
  side.push({ u: -68.6, y: 14.5, w: 1, h: 2.15, fill: M.STEEL, fillTint: 0x6d3129, fillWear: 40, frame: 0x4a221d, seed: 3 })
  wall(make, plane('x', 13, -1), { from: -77.1, to: -35.4, bottom: 13.2, top: 20.9, kind: M.BRICK, tint: 0x8d6146, seed: 121, wear: 85, openings: side })
  coping(make, plane('x', 13, -1), -77.1, -35.4, 20.9, 0x7a4632, .14, .09)
  wall(make, plane('z', -77.1, -1), { from: 13, to: 22, bottom: 13.2, top: 20.9, kind: M.BRICK, tint: 0x8d6146, seed: 122, wear: 80, openings: [{ ...steel, u: 14.6, y: 16, w: 5, h: 2.2, columns: 4, seed: 520 }] })
  slab(make, plane('z', -77.1, -1), M.RIBBED, 13, 22, 19.2, 20.9, 0, .06, 0x6b3f2e, 5, 45)
  make.box(M.MEMBRANE, 13.2, 22, 20.3, 20.5, -57.7, -35.6, 0x3a3b3c, 4)
  make.box(M.MEMBRANE, 13.2, 22, 20.3, 20.5, -76.9, -57.7, 0x8d8370, 5)
  make.box(M.BRICK, 13.2, 22, 20.4, 20.95, -57.85, -57.6, 0x8d6146, 5)
  hvac(make, 21, 20.5, -66.6, 1.5, 1.2, 1.7)
  hvac(make, 17.5, 23.1, -30.5, 1.9, 1.5, 1.6)
  wallPack(make, light, 12.98, 18.9, -60.8, [-1, 0, 0])
  wallPack(make, light, 12.98, 18.9, -43.4, [-1, 0, 0])
  for (const [x, z] of [[12.6, -78.6], [12.6, -35], [9.4, -34.9], [.5, -38], [.5, -14.6], [9.4, -14.6]]) bollard(make, x, z)
  dumpster(make, 11.4, -66.4, 0x2c5139)
  dumpster(make, 11.4, -70.2, 0x37474f)
  for (const z of [-38.6, -50.5, -74]) {
    make.tube(M.STEEL, [[12.92, 20.8, z], [12.92, streetHeight(12.9, z), z]], .05, 0x6b655b, 8, 3, 45)
  }
  gasMeters(make, 12.86, -53.2)
  for (let i = 0; i < 3; i++) make.box(M.STEEL, 12.7, 13, 15.3 + i * .02, 16.35, -46.6 - i * .75, -46.05 - i * .75, 0x858a88, 4 + i, 18)
  make.tube(M.STEEL, [[12.9, 16.3, -46.3], [12.9, 20.7, -46.3]], .035, 0x858a88, 7)
}

function dumpster(make, x, z, tint) {
  const y = streetHeight(x, z)
  make.box(M.RIBBED, x - .85, x + .85, y + .14, y + 1.3, z - .95, z + .95, tint, 4, 45, 38)
  make.box(M.STEEL, x - .9, x + .9, y + 1.24, y + 1.31, z - 1, z + 1, tint, 4, 40)
  for (const s of [-.49, .49]) make.beam(M.PLAIN, [x - .92, y + 1.33, z + s], [x + .92, y + 1.52, z + s], .94, .04, 0x1c1d1e)
  for (const s of [-1, 1]) make.box(M.STEEL, x - .5, x + .3, y + .62, y + .78, z + s * 1.03 - .06, z + s * 1.03 + .06, tint, 5, 40)
  for (const a of [-.7, .7]) for (const b of [-.8, .8]) make.beam(M.PLAIN, [x + a - .04, y + .08, z + b], [x + a + .04, y + .08, z + b], .16, .16, 0x18191a)
}

function gasMeters(make, x, z) {
  const y = streetHeight(x - .3, z)
  make.tube(M.STEEL, [[x, y + 1.1, z - 1.2], [x, y + 1.1, z + 1.2]], .035, 0x9a9c98, 8)
  for (let i = 0; i < 4; i++) {
    const at = z - .9 + i * .6
    make.tube(M.STEEL, [[x, y + 1.1, at], [x - .16, y + 1.1, at], [x - .16, y + .75, at]], .02, 0x9a9c98, 7)
    make.box(M.STEEL, x - .28, x - .05, y + .4, y + .76, at - .13, at + .13, 0xa9aca6, 4, 14)
    make.disk(M.PLAIN, [x - .16, y + .765, at], .06, 0x252627, 10)
  }
  make.tube(M.STEEL, [[x, y + 1.1, z + 1.2], [x, y - .1, z + 1.2]], .035, 0xc9a13a, 8, 3, 20)
}
