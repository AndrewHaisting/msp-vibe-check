import { M, plane, slab, wall, coping, hvac, wallPack, streetHeight } from './tyler-kit.js'
import { layer } from './pavement.js'
import { tree, shrub, random } from './plants.js'

const white = 0xd2cdbd, yellow = 0xd09b1e, walk = 0xa59d8e, road = 0x6b665e

export function avenue({ make }) {
  const { area } = layer(make)
  area(M.ASPHALT, -232, 152, 102.6, 119.8, road, 0, 31, 55)
  area(M.ASPHALT, -199.4, -187, 66, 102.6, 0x7a746a, 0, 32, 85)
  area(M.ASPHALT, -200, -187, 23.4, 66, 0x7a746a, 0, 32, 85)
  area(M.ASPHALT, -196, -182.6, 119.8, 136, 0x7a746a, 0, 33, 80)
  area(M.ASPHALT, 2, 15, 72, 102.6, 0x77716a, 0, 34, 75)
  area(M.SOIL, -183, .4, 72, 99, 0x8d7f69, 0, 35)
  area(M.ASPHALT, 18, 100, 72, 94, 0x7d7568, 0, 36, 85)
  area(M.TURF, 18, 100, 94, 98.4, 0x6a7040, .02, 37)
  area(M.TURF, -183, .4, 96.6, 98.4, 0x77743f, .02, 38)
  for (const [a, b] of [[-187, 2], [15, 152], [-232, -199.4]]) {
    area(M.CONCRETE, a, b, 98.4, 101.6, walk, .1, 39, 50, 165)
    area(M.CONCRETE, a, b, 102.25, 102.6, 0xa7a092, .13, 40, 50)
    area(M.CONCRETE, a, b, 101.6, 102.25, walk, .12, 41, 55, 165)
  }
  for (const [a, b] of [[-182.6, -75], [-69, -16], [-9, 21], [29, 70], [83, 152], [-232, -196]]) {
    area(M.CONCRETE, a, b, 119.8, 120.1, 0xa7a092, .13, 42, 50)
    area(M.CONCRETE, a, b, 120.1, 124, walk, .11, 43, 50, 165)
  }
  area(M.TURF, -182.6, -94, 124, 136, 0x61703b, .06, 44)
  area(M.ASPHALT, -94, -68, 119.8, 136, 0x7d7568, .02, 45, 80)
  area(M.TURF, -68, -17, 124, 129.5, 0x67743d, .06, 46)
  area(M.ASPHALT, -68, -17, 129.5, 136, 0x7d7568, .02, 47, 80)
  area(M.TURF, -16, 21, 124, 136, 0x67743d, .04, 48)
  area(M.ASPHALT, 21, 70, 119.8, 136, 0x7d7568, .02, 49, 80)
  area(M.CONCRETE, 70, 83, 119.8, 136, 0x99918a, .02, 50, 60, 200)
  area(M.ASPHALT, 83, 152, 124, 136, 0x7d7568, .02, 51, 80)
  area(M.ASPHALT, 100, 152, 0, 98.4, 0x7a746b, .003, 52, 60)
  area(M.CONCRETE, -187, -183.6, 20, 98.4, walk, .1, 53, 70, 165)
  area(M.CONCRETE, .4, 2, 66, 98.4, 0xaaa295, .1, 54, 60, 150)
  area(M.CONCRETE, 15, 17.8, 26, 98.4, walk, .1, 55, 50, 150)
  area(M.TURF, -232, -201.5, -30, 98.4, 0x6a7440, .02, 56)
}

export function avenueMarks({ make }) {
  const { area, stroke } = layer(make)
  const dash = (z, from, to, tint) => {
    for (let x = from; x < to; x += 12.2) stroke(M.PAINT, [[x, z], [Math.min(to, x + 3.05), z]], .1, tint, .008, x & 255, 40)
  }
  for (const [a, b] of [[-232, -201], [-180, 0], [18, 152]]) {
    dash(106.3, a, b, white)
    dash(116.2, a, b, white)
  }
  for (const [a, b] of [[-232, -204], [-179, 34]]) for (const z of [109.5, 112.3]) stroke(M.PAINT, [[a, z], [b, z]], .1, yellow, .008, 5, 36)
  for (const x of [-202.4, -181]) for (let z = 103.2; z < 119.4; z += 1.25) area(M.PAINT, x - 1.5, x + 1.5, z, z + .6, white, .009, z * 3 & 255, 40)
  for (const z of [100.2, 121.8]) for (let x = -198.8; x < -187.5; x += 1.25) area(M.PAINT, x, x + .6, z - 1.4, z + 1.4, white, .009, x & 255, 42)
  for (let x = 2.6; x < 14.6; x += 1.25) area(M.PAINT, x, x + .6, 98.8, 101.4, white, .009, x * 3 & 255, 46)
  stroke(M.PAINT, [[8.6, 30], [8.6, 96]], .1, yellow, .007, 7, 60)
  for (let i = 0; i < 16; i++) stroke(M.PAINT, [[104 + (i % 2) * 14.5, 28 + (i >> 1) * 2.75], [109.5 + (i % 2) * 14.5, 28 + (i >> 1) * 2.75]], .1, white, .007, i, 45)
  for (let i = 0; i < 14; i++) stroke(M.PAINT, [[-62 + i * 2.75, 130.4], [-62 + i * 2.75, 136]], .1, white, .03, i, 48)
}

function shop(make, light, { x0, x1, z0, z1, height, kind = M.BRICK, tint, seed, front = 1, bays = 4, sign, letters, cap = 0x4a4c4c, room = 0, doors = 0 }) {
  const ground = Math.min(streetHeight(x0, z0), streetHeight(x1, z0), streetHeight(x0, z1), streetHeight(x1, z1))
  const top = ground + height, bottom = ground - .6
  const glass = { h: Math.min(2.4, height - 1.7), columns: 3, rows: [.72], frame: 0x25282a, room, lit: 45, depth: .16, sill: M.STONE }
  const along = (from, to, faceSeed, open) => {
    const n = Math.max(1, open ? bays : Math.round((to - from) / 9)), pitch = (to - from) / n
    return Array.from({ length: n }, (_, i) => {
      const u = from + pitch * i + pitch * .15
      if (open && i < doors) return { u, y: ground + .1, w: pitch * .7, h: Math.min(3.4, height - 1.2), fill: M.RIBBED, fillTint: 0xa3a59f, fillWear: 25, columns: 1, rows: 4, frame: 0x55595a, seed: 4 + i }
      return { ...glass, u, y: ground + (open ? .75 : 1.5), w: pitch * (open ? .7 : .4), h: open ? glass.h : Math.min(1.3, height - 2.4), seed: faceSeed + i }
    })
  }
  for (const [axis, at, out, from, to, open] of [['z', z1, 1, x0, x1, front > 0], ['z', z0, -1, x0, x1, front < 0], ['x', x0, -1, z0, z1, false], ['x', x1, 1, z0, z1, false]]) {
    const site = plane(axis, at, out)
    wall(make, site, { from, to, bottom, top, kind, tint, seed, wear: 45, openings: along(from, to, seed + axis.length * 7 + (at & 15), open) })
    coping(make, site, from, to, top, cap, .14, .07)
  }
  make.box(M.MEMBRANE, x0 + .3, x1 - .3, top - .5, top - .35, z0 + .3, z1 - .3, 0x57585a, seed)
  hvac(make, (x0 + x1) / 2, top - .35, (z0 + z1) / 2, 1.8, 1.3, 1.6)
  if (sign) {
    const at = front > 0 ? z1 : z0
    letters.write(sign, [(x0 + x1) / 2, top - .75, at + front * .02], [front, 0, 0], [0, 1, 0], Math.min((x1 - x0) * .7, sign.length * .52), .62, 0xf2eee2, { depth: .05, glow: 30 })
    light.lamp([(x0 + x1) / 2, top - .3, at + front * 1.5], 0xffd9a8, 34, 14, [0, -1, -front * .2], -.1)
  }
}

export function avenueShops({ make, light, letters }) {
  const build = options => shop(make, light, { letters, ...options })
  build({ x0: 19.4, x1: 51.6, z0: 62.4, z1: 74.2, height: 5, tint: 0xb6ae9f, kind: M.BLOCK, seed: 21, bays: 5 })
  build({ x0: 19.4, x1: 54.4, z0: 74.2, z1: 80, height: 4.2, tint: 0xd6d2c6, kind: M.BLOCK, seed: 22, bays: 7, doors: 5, sign: 'MR. TIRE', cap: 0x23365f })
  build({ x0: -170.6, x1: -152.6, z0: 37, z1: 57.4, height: 5.2, tint: 0x7a4a39, seed: 23, bays: 3, doors: 1 })
  build({ x0: -117.6, x1: -88, z0: 38.8, z1: 53, height: 4.6, tint: 0x5b6266, kind: M.RIBBED, seed: 24, bays: 4, doors: 3 })
  build({ x0: -170.6, x1: -154.8, z0: 65, z1: 97.4, height: 5.4, tint: 0x8c6a50, seed: 25, bays: 3 })
  build({ x0: -182.4, x1: -170.6, z0: 87, z1: 97.4, height: 5.2, tint: 0x8c6a50, seed: 26, bays: 2 })
  build({ x0: -154.8, x1: -135.4, z0: 63, z1: 97.6, height: 6.4, tint: 0x9b9384, kind: M.BLOCK, seed: 27, bays: 4, doors: 1 })
  build({ x0: -135.2, x1: -116, z0: 65, z1: 78.4, height: 4.4, tint: 0x8d877b, kind: M.BLOCK, seed: 28, bays: 3, doors: 2 })
  build({ x0: -112.6, x1: -96.2, z0: 83.6, z1: 93.2, height: 4.2, tint: 0xa7583f, seed: 29, bays: 3 })
  build({ x0: -96.2, x1: -79.6, z0: 84, z1: 97.6, height: 4.6, tint: 0xc9c0ad, seed: 30, bays: 4 })
  build({ x0: -112, x1: -103.6, z0: 124.7, z1: 131, height: 3.5, tint: 0xded9cb, kind: M.PLAIN, seed: 31, front: -1, bays: 3, sign: 'IDEAL DINER', cap: 0xa62a26, room: 2 })
  build({ x0: -8.4, x1: 14, z0: 130.4, z1: 136, height: 5.6, tint: 0x8f8b80, kind: M.BLOCK, seed: 32, front: -1, bays: 4 })
  build({ x0: 85, x1: 99, z0: 125.4, z1: 136, height: 4.4, tint: 0x8a5a45, seed: 33, front: -1, bays: 3 })
  build({ x0: 99, x1: 120.4, z0: 128.8, z1: 136, height: 4, tint: 0x8a5a45, seed: 34, front: -1, bays: 4 })
  house(make, -140.4, -132.8, 129.8, 136, 0xd7d2c4, 0x4c4a49, 35)
  house(make, -153, -144.4, 130, 136, 0x9fae9f, 0x56504a, 36)
  house(make, -123.3, -115, 127.5, 136, 0xc4b793, 0x5b4038, 37)
  house(make, -102.8, -95.8, 132, 136, 0x8f9fae, 0x45474a, 38)
}

function house(make, x0, x1, z0, z1, tint, roofTint, seed) {
  const g = streetHeight((x0 + x1) / 2, z0), eave = g + 5.7, peak = eave + 3.1, mid = (x0 + x1) / 2
  const site = plane('z', z0, -1), sashes = { w: 1, h: 1.55, frame: 0xe6e2d6, rows: [.5], room: 3, lit: 60, depth: .08, seed }
  wall(make, site, { from: x0, to: x1, bottom: g - .4, top: eave, kind: M.WOOD, tint, seed, openings: [{ ...sashes, u: x0 + 1, y: g + 3.7 }, { ...sashes, u: x1 - 2, y: g + 3.7 }, { ...sashes, u: x0 + 1, y: g + 1.1, w: 1.8 }, { u: x1 - 2.2, y: g + .5, w: .95, h: 2.1, fill: M.WOOD, fillTint: 0x6a3a2c, frame: 0xe6e2d6 }] })
  make.face(M.WOOD, [[x1, eave, z0], [x0, eave, z0], [mid, peak, z0]], tint, seed)
  for (const [x, out] of [[x0, -1], [x1, 1]]) wall(make, plane('x', x, out), { from: z0, to: z1, bottom: g - .4, top: eave, kind: M.WOOD, tint, seed, openings: [{ ...sashes, u: z0 + 2, y: g + 1.1 }, { ...sashes, u: z0 + 2, y: g + 3.7 }] })
  for (const s of [-1, 1]) {
    const edge = s < 0 ? x0 - .4 : x1 + .4
    const p = [[edge, eave - .35, z1], [edge, eave - .35, z0 - .4], [mid, peak + .06, z0 - .4], [mid, peak + .06, z1]]
    make.face(M.MEMBRANE, s < 0 ? p.reverse() : p, roofTint, seed)
  }
  make.box(M.WOOD, x0 + .4, x1 - .4, g, g + .5, z0 - 2, z0, 0x8d887c, seed)
  make.box(M.MEMBRANE, x0 + .2, x1 - .2, g + 2.85, g + 3, z0 - 2.2, z0, roofTint, seed)
  for (const x of [x0 + .5, x1 - .5]) make.box(M.PLAIN, x - .07, x + .07, g + .5, g + 2.85, z0 - 2, z0 - 1.86, 0xe6e2d6)
}

export function avenueFurniture({ make, light, letters }) {
  for (let i = 0; i < 12; i++) {
    const x = -176 + i * 27.5, y = streetHeight(x, 101.9)
    make.tube(M.STEEL, [[x, y, 101.9], [x, y + 8.6, 101.9], [x, y + 9.1, 103], [x, y + 9.2, 104.4]], t => .1 - t * .05, 0x4c4f50, 8, 3, 15)
    make.box(M.PLAIN, x - .15, x + .15, y + 9.12, y + 9.26, 104.2, 105, 0x3a3c3d)
    make.box(M.GLOW, x - .12, x + .12, y + 9.1, y + 9.12, 104.25, 104.95, 0xffe0b0, 1, 60, 85)
    light.lamp([x, y + 9, 104.8], 0xffcf98, 260, 32, [0, -1, .2], -.1)
  }
  for (const [x, z, turn] of [[-184.4, 101.8, 1], [-201, 119.8, -1]]) {
    const y = streetHeight(x, z), reach = turn * 7.4
    make.tube(M.STEEL, [[x, y, z], [x, y + 6.2, z]], .1, 0x55585a, 10, 3, 12)
    make.tube(M.STEEL, [[x, y + 6, z], [x, y + 6.5, z + reach]], t => .07 - t * .03, 0x55585a, 8, 3, 12)
    for (const d of [.55, .97]) signal(make, x, y + 5.5, z + reach * d, turn)
  }
  chainFence(make, [[-79, 98.2], [.1, 98.2], [.1, 58.4]])
  chainFence(make, [[-183.4, 33], [-183.4, 62]])
  const y = streetHeight(-173, 101) 
  make.tube(M.STEEL, [[-173, y, 101], [-173, y + 2.7, 101]], .03, 0x6c706e, 7)
  make.box(M.PLAIN, -173.25, -172.75, y + 2.1, y + 2.7, 100.98, 101.02, 0x1d4c8f)
  letters.write('10', [-173, y + 2.42, 101.03], [1, 0, 0], [0, 1, 0], .3, .26, 0xffffff)
}

function signal(make, x, y, z, turn) {
  make.box(M.PLAIN, x - .16, x + .16, y, y + 1.1, z - .19, z + .19, 0xc3981d)
  ;[0xff3b24, 0xffb21f, 0x32e08a].forEach((tint, i) => {
    for (const s of [-1, 1]) make.box(i === (turn > 0 ? 0 : 2) ? M.GLOW : M.PLAIN, x + s * .16 - .01, x + s * .16 + .01, y + .78 - i * .34, y + 1.02 - i * .34, z - .12, z + .12, i === (turn > 0 ? 0 : 2) ? tint : 0x2b2a28, 2, 90, 40)
  })
}

export function chainFence(make, path, height = 1.85) {
  for (let i = 0; i < path.length - 1; i++) {
    const [x0, z0] = path[i], [x1, z1] = path[i + 1]
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 3))
    let before
    for (let k = 0; k <= n; k++) {
      const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n, y = streetHeight(x, z)
      make.tube(M.STEEL, [[x, y - .05, z], [x, y + height + .05, z]], .03, 0x8e928f, 6, 3, 25)
      if (before) {
        const [a, b, c] = before
        make.tube(M.STEEL, [[a, b + height, c], [x, y + height, z]], .02, 0x8e928f, 5, 3, 25)
        make.face(M.MESH, [[a, b + .04, c], [x, y + .04, z], [x, y + height, z], [a, b + height, c]], 0x8e928f)
        make.face(M.MESH, [[x, y + .04, z], [a, b + .04, c], [a, b + height, c], [x, y + height, z]], 0x8e928f)
      }
      before = [x, y, z]
    }
  }
}

export function avenueTrees({ make }) {
  const roll = random(77)
  for (let i = 0; i < 14; i++) tree(make, -70 + i * 5.1, 58.9 + roll() * .7, 4.2 + roll() * 2, .7, 1200 + i, { stems: 2, density: .6 })
  for (const [x, z, h] of [[-192, 122, 9], [-205, 60, 13], [-212, 78, 12], [-206, 30, 11], [-175, 130, 10], [-164, 133, 12], [-128, 126, 8], [-90, 128, 9], [16.5, 97, 7], [98, 60, 9], [99, 74, 8], [-62, 127, 7], [-24, 127, 8], [18, 127, 9]]) tree(make, x, z, h, .85, Math.round(1300 + x + z * 3), { density: .9 })
  for (let i = 0; i < 24; i++) shrub(make, 20 + i * 3.3, streetHeight(20 + i * 3.3, 97), 97, .45, 1500 + i, undefined, 10)
}
