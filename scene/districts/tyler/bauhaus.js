import { M, plane, slab, panel, wall, coping, wallPack, hvac, bollard, streetHeight } from './tyler-kit.js'
import { layer } from './ground.js'

const brick = 0x8c5a40, coal = 0x17191b
const front = plane('z', -87.5, 1)

export function bauhaus({ make, light, letters }) {
  const door = { w: 4.3, h: 3.7, columns: 4, rows: [.2, .4, .6, .8], frame: 0x9da1a1, room: 2, lit: 100, depth: .18, bar: .06, edge: .08 }
  const high = { w: 4.3, h: 1.7, columns: 4, rows: [.5], frame: coal, room: 2, lit: 85, depth: .2, sill: M.STONE }
  const openings = []
  const starts = [-45.2, -40, -34.8, -29.6, -24.4]
  starts.forEach((u, i) => {
    openings.push({ ...door, u, y: 14.95, seed: 400 + i }, { ...high, u, y: 20.1, seed: 410 + i })
  })
  openings.push({ u: -18.6, y: 14.98, w: 2.1, h: 2.5, columns: 2, frame: coal, room: 2, lit: 100, depth: .3, edge: .09, seed: 9 })
  openings.push({ u: -18.6, y: 17.55, w: 2.1, h: .8, columns: 2, frame: coal, room: 2, lit: 100, depth: .3, seed: 9 })
  for (let i = 0; i < 3; i++) openings.push({ ...high, u: -14.4 + i * 5.4, w: 3.8, y: 20.1, seed: 420 + i })
  openings.push({ u: 2.2, y: 14.9, w: 3, h: 3.6, fill: M.RIBBED, fillTint: 0x92968f, fillWear: 25, frame: 0x4b5051, seed: 8 })
  wall(make, front, { from: -46.8, to: 6.3, bottom: 14, top: 25.6, kind: M.BRICK, tint: brick, seed: 111, wear: 62, openings })
  for (const u of [-46.8, -40.75, -35.55, -30.35, -25.15, -19.4, -15.6, 5.7]) {
    slab(make, front, M.BRICK, u, u + .6, 14, 25.2, 0, .14, brick, 112, 60)
    slab(make, front, M.STONE, u - .03, u + .63, 25.2, 25.32, 0, .18, 0xb0a693, 5, 50)
  }
  slab(make, front, M.CONCRETE, -46.8, 6.3, 14, 15.25, 0, .04, 0x8f8878, 5, 80)
  coping(make, front, -46.8, 6.3, 25.6, 0x3e4244)
  slab(make, front, M.STEEL, -44.6, -20.4, 22.15, 22.27, .12, .3, 0x232628, 5, 15)
  letters.write('BAUHAUS BREW LABS', [-32.5, 23.45, .17 - 87.5], [1, 0, 0], [0, 1, 0], 20.5, 1.5, 0xf4efe3, { depth: .12, glow: 42, weight: 800, family: 'Futura, "Century Gothic", sans-serif' })
  for (const x of [-39, -26]) light.lamp([x, 23.4, -84.6], 0xffd9a6, 30, 9, [0, 0, -1], 0)
  mural(make)
  for (const u of [-43, -32.6, -22.2, -8, 1]) {
    make.tube(M.PLAIN, [[u, 19.75, -87.45], [u, 19.95, -87.2], [u, 19.9, -86.7]], .02, coal, 6)
    make.tube(M.PLAIN, [[u, 19.9, -86.7], [u, 19.7, -86.7]], t => .05 + .16 * t, coal, 12)
    make.disk(M.GLOW, [u, 19.72, -86.7], .14, 0xffdfb0, 10, 1, -1, 60)
    light.lamp([u, 19.6, -86.65], 0xffc98d, 22, 12, [0, -1, .18], 0)
  }
  roofline(make)
  rear(make, light)
  frontYard(make, letters)
}

function mural(make) {
  const at = d => -87.5 + d
  const quad = (x0, x1, y0, y1, tint, d = .012) => make.face(M.PAINT, [[x0, y0, at(d)], [x1, y0, at(d)], [x1, y1, at(d)], [x0, y1, at(d)]], tint, x0 * 5 & 255, 14)
  const disc = (x, y, r, tint, d, from = 0, sweep = Math.PI * 2) => {
    const points = Array.from({ length: 25 }, (_, i) => [x + Math.cos(from + sweep * i / 24) * r, y + Math.sin(from + sweep * i / 24) * r, at(d)])
    make.face(M.PAINT, sweep < 6 ? [[x, y, at(d)], ...points] : points, tint, 9, 14)
  }
  const triangle = (a, b, c, tint, d) => make.face(M.PAINT, [a, b, c].map(([x, y]) => [x, y, at(d)]), tint, 4, 14)
  quad(-14.9, 1.5, 15.3, 19.2, 0xe9dfc8)
  quad(-14.9, -10.9, 15.3, 19.2, 0xc7402b, .016)
  disc(-12.9, 17.25, 1.55, 0xf0b428, .02)
  disc(-12.9, 17.25, 1.55, 0x1c2f63, .024, Math.PI / 2, Math.PI)
  disc(-12.9, 17.25, .55, 0xe9dfc8, .028)
  triangle([-10.9, 15.3], [-6.9, 15.3], [-6.9, 19.2], 0x23499a, .016)
  triangle([-10.9, 15.3], [-6.9, 19.2], [-10.9, 19.2], 0xf0b428, .016)
  disc(-8.9, 17.25, .95, 0xc7402b, .02)
  for (let i = 0; i < 6; i++) quad(-6.9, -2.7, 15.3 + i * .65, 15.63 + i * .65, i % 2 ? 0x1f1d1c : 0xc7402b, .016)
  disc(-4.8, 15.3, 1.95, 0xf0b428, .02, 0, Math.PI)
  disc(-4.8, 15.3, 1.2, 0x23499a, .024, 0, Math.PI)
  quad(-2.7, 1.5, 15.3, 19.2, 0x2c7a72, .016)
  disc(-.6, 17.25, 1.7, 0xe9dfc8, .02, -Math.PI / 2, Math.PI)
  disc(-.6, 17.25, 1.7, 0x1f1d1c, .02, Math.PI / 2, Math.PI)
  disc(-.6, 17.25, .7, 0xc7402b, .024)
}

function roofline(make) {
  const z0 = -103, z1 = -87.8, y1 = 25.3, y0 = 23.7
  const at = (x, z, d = 0) => [x, y0 + (y1 - y0) * (z - z0) / (z1 - z0) + d, z]
  make.face(M.MEMBRANE, [at(-46.6, z1), at(6.1, z1), at(6.1, z0), at(-46.6, z0)], 0x4c4e50, 6)
  for (const [x, z] of [[-41, -92], [-17, -91.6], [3.4, -89.6], [-31, -97]]) hvac(make, x, at(0, z)[1], z, 1.7, 1.3, 1.4)
  make.box(M.RIBBED, -24.6, -23.2, 24, 25.2, -94, -92.6, 0x9a4a30, 4, 45)
  for (const [x, z, h, r] of [[-11, -92.4, 3.2, .22], [-10.2, -92.4, 2.8, .14], [-36, -95, 1.5, .12]]) {
    const y = at(0, z)[1]
    make.drum(M.STEEL, x, y, y + h, z, r, 0xb6b9b6, 12, 3, 12)
    make.tube(M.STEEL, [[x, y + h + .1, z], [x, y + h + .4, z]], t => r * 1.8 * (1 - t) + .02, 0xb6b9b6, 12)
  }
  make.box(M.BRICK, 4.3, 5.7, 24, 29.2, -101.5, -100, brick, 7, 90)
  make.box(M.STONE, 4.2, 5.8, 29.2, 29.4, -101.6, -99.9, 0xa79d8a, 7, 70)
}

function rear(make, light) {
  const steel = { columns: 4, rows: [.33, .66], frame: 0x2a2e30, room: 2, lit: 70, depth: .2, sill: M.STONE }
  const back = plane('z', -103, -1)
  wall(make, back, {
    from: -46.8, to: 6.3, bottom: 13.8, top: 23.8, kind: M.BRICK, tint: brick, seed: 114, wear: 80,
    openings: [
      ...Array.from({ length: 8 }, (_, i) => ({ ...steel, u: -44.6 + i * 6.1, y: 18.7, w: 3.9, h: 2.6, seed: 430 + i })),
      { u: -7.4, y: 14.8, w: 3.4, h: 3.5, fill: M.RIBBED, fillTint: 0x92968f, frame: 0x4b5051, seed: 8 },
      { u: -20, y: 14.9, w: 1.1, h: 2.2, fill: M.STEEL, fillTint: 0x53605f, frame: 0x363b3c, seed: 8 },
    ],
  })
  coping(make, back, -46.8, 6.3, 23.8, 0x3e4244)
  wall(make, plane('x', 6.3, 1), {
    from: -103, to: -87.5, bottom: 13.8, top: 25.3, kind: M.BRICK, tint: brick, seed: 115, wear: 75,
    openings: [{ ...steel, u: -101, y: 18.7, w: 4, h: 2.6, seed: 440 }, { ...steel, u: -94.6, y: 18.7, w: 4, h: 2.6, seed: 441 }],
  })
  wall(make, plane('x', -46.8, -1), {
    from: -103, to: -87.5, bottom: 13.8, top: 24.3, kind: M.BRICK, tint: brick, seed: 116, wear: 55,
    openings: [
      { ...steel, u: -101.6, y: 14.95, w: 4.2, h: 3.7, rows: [.2, .4, .6, .8], frame: 0x9da1a1, lit: 100, seed: 442 },
      { ...steel, u: -96, y: 14.95, w: 4.2, h: 3.7, rows: [.2, .4, .6, .8], frame: 0x9da1a1, lit: 100, seed: 443 },
      { u: -90.4, y: 14.95, w: 1.9, h: 2.6, columns: 2, frame: coal, room: 2, lit: 100, seed: 442, depth: .25 },
    ],
  })
  wallPack(make, light, -28, 21.8, -103.02, [0, 0, -1])
  const g = streetHeight(-8, -107)
  for (const [x, z, r, h] of [[-13, -106.4, 1.5, 7.4], [-9.2, -106.4, 1.5, 7.4], [-1.6, -106, 1.15, 5.2], [1.6, -106, 1.15, 5.2]]) {
    make.tube(M.STEEL, [[x, g + 1.4, z], [x, g + h, z]], r, 0xd3d6d2, 24, 4, 8)
    make.tube(M.STEEL, [[x, g + h, z], [x, g + h + .55, z]], t => r * (1 - t * .82), 0xc6cac6, 24, 4, 10)
    make.tube(M.STEEL, [[x, g + .5, z], [x, g + 1.4, z]], t => r * (.12 + t * .88), 0xc6cac6, 24, 4, 10)
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + .78
      make.beam(M.STEEL, [x + Math.cos(a) * r * .9, g - .1, z + Math.sin(a) * r * .9], [x + Math.cos(a) * r * .9, g + 1.8, z + Math.sin(a) * r * .9], .13, .13, 0x9ba09d, 4)
    }
  }
}

function frontYard(make, letters) {
  const g = streetHeight(-37.6, -86)
  make.box(M.RIBBED, -39.4, -36.2, g, g + 1.05, -87.3, -85.2, 0x4e5355, 5, 20)
  make.box(M.WOOD, -39.5, -36.1, g + 1.05, g + 1.11, -87.35, -85.1, 0xa6794b, 5)
  for (const x of [-20, -15.4, 1.6, 5.8]) bollard(make, x, -86.7)
  for (let i = 0; i < 5; i++) {
    const x = -33.7 + i * .72
    make.tube(M.STEEL, [[x, g, -86.6], [x, g + .82, -86.6], [x + .1, g + .9, -86.6], [x + .38, g + .9, -86.6], [x + .48, g + .82, -86.6], [x + .48, g, -86.6]], .025, 0x2d3032, 8)
  }
}

export function patio({ make, light, letters }) {
  const orange = 0xd9601f
  const tables = [[-49, -79.6], [-49, -83.2], [-49, -86.4], [-49.6, -90.6], [-49.6, -94], [-49.6, -97.4], [-49.6, -100.8], [-61.6, -83.6], [-61.6, -87.2], [-61.6, -96]]
  tables.forEach(([x, z], i) => picnic(make, x, z, i % 3 === 1 ? 0x2f6fa3 : orange))
  for (let i = 0; i < 6; i++) picnic(make, -43 + i * 3.6, -110.6 + (i % 2) * 2.7, i % 2 ? 0xe0ad10 : orange)
  const spans = [[[-62.7, -79], [-47.4, -84]], [[-47.4, -84], [-62.7, -89]], [[-62.7, -89], [-47.4, -94]], [[-47.4, -94], [-62.7, -99]], [[-62.7, -99], [-47.4, -103]]]
  for (const [[x0, z0], [x1, z1]] of spans) festoon(make, [x0, 19.6, z0], [x1, 19.6, z1], .75, 15)
  for (const z of [-82, -89.5, -97]) light.lamp([-55, 19.2, z], 0xffbd74, 34, 15, [0, -1, 0], -.6)
  for (const [x, z] of [[-62, -91.4], [-62, -100.5], [-48, -103]]) heater(make, x, z)
  const g = streetHeight(-62.8, -84)
  make.box(M.WOOD, -63, -62.85, g, g + 1.15, -103.2, -78.6, 0x8f653b, 4)
  for (let z = -103; z < -78; z += 2.4) make.box(M.STEEL, -63.05, -62.95, g - .1, g + 1.2, z - .04, z + .04, 0x2a2c2d, 5, 30)
  cornhole(make, -44, -105.4)
  letters.write('B×H×S', [-46.86, 21.4, -95.5], [0, 0, -1], [0, 1, 0], 6.6, 1.7, 0xf4efe3, { depth: .02, weight: 800, family: 'Futura, "Century Gothic", sans-serif' })
}

function picnic(make, x, z, tint) {
  const y = streetHeight(x, z)
  for (let i = 0; i < 4; i++) make.box(M.WOOD, x - .95, x + .95, y + .72, y + .765, z - .37 + i * .19, z - .2 + i * .19, tint, i * 40)
  for (const s of [-1, 1]) {
    for (const k of [0, 1]) {
      const a = z + s * (.62 + k * .15)
      make.box(M.WOOD, x - .95, x + .95, y + .42, y + .46, a - .065, a + .065, tint, 10 + k * 40)
    }
    const u = x + s * .7
    make.box(M.STEEL, u - .025, u + .025, y + .37, y + .42, z - .82, z + .82, 0x232527, 4, 15)
    for (const k of [-1, 1]) make.beam(M.STEEL, [u, y, z + k * .74], [u, y + .72, z + k * .24], .05, .05, 0x232527, 4, undefined, 15)
  }
}

export function festoon(make, a, b, sag, bulbs, lit = 90) {
  const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
  make.tube(M.PLAIN, Array.from({ length: 13 }, (_, i) => at(i / 12)), .009, 0x111212, 4)
  for (let i = 0; i < bulbs; i++) {
    const [x, y, z] = at((i + .5) / bulbs)
    make.tube(M.PLAIN, [[x, y, z], [x, y - .07, z]], .017, 0x161717, 5)
    make.ball(M.GLOW, x, y - .11, z, .042, 0xffd08a, 3, lit)
  }
}

function heater(make, x, z) {
  const y = streetHeight(x, z)
  make.drum(M.STEEL, x, y, y + .75, z, .2, 0x9ea2a0, 14, 3, 12)
  make.tube(M.STEEL, [[x, y + .7, z], [x, y + 2.05, z]], .03, 0x9ea2a0, 8)
  make.drum(M.STEEL, x, y + 2, y + 2.2, z, .1, 0x6c6f6d, 12, 3, 30)
  make.tube(M.STEEL, [[x, y + 2.2, z], [x, y + 2.32, z]], t => .43 * (1 - t) + .02, 0xb4b7b4, 18)
}

function cornhole(make, x, z) {
  const y = streetHeight(x, z)
  make.face(M.WOOD, [[x - .3, y + .06, z + .6], [x + .3, y + .06, z + .6], [x + .3, y + .3, z - .6], [x - .3, y + .3, z - .6]], 0xc99a62, 3)
  make.box(M.WOOD, x - .3, x + .3, y, y + .28, z - .6, z - .56, 0x8f653b, 3)
}

export function wingLoft({ make }) {
  const pen = layer(make)
  const chalk = 0xe6dcb4, rootZ = -80.2, tipZ = -101.4, lead = -59.6
  const span = rootZ - tipZ
  const edge = t => [lead + t * 1.35, lead + 5.18 - t * 1.62]
  const point = (t, c) => {
    const [a, b] = edge(t)
    return [a + (b - a) * c, rootZ - t * span]
  }
  const nose = Array.from({ length: 9 }, (_, i) => {
    const a = -Math.PI / 2 + Math.PI * i / 8
    const [p, q] = edge(1)
    return [(p + q) / 2 + Math.sin(a) * (q - p) / 2, tipZ - Math.cos(a) * 1.15]
  })
  pen.stroke(M.PAINT, [point(0, 0), point(1, 0)], .13, chalk, .009, 30, 27)
  pen.stroke(M.PAINT, [point(0, 1), point(1, 1)], .13, chalk, .009, 31, 27)
  pen.stroke(M.PAINT, [point(0, 0), point(0, 1)], .13, chalk, .009, 32, 33)
  pen.stroke(M.PAINT, nose, .13, chalk, .009, 33, 33)
  for (const c of [.17, .58]) pen.stroke(M.PAINT, [point(0, c), point(1, c)], .07, chalk, .009, 34, 42)
  for (let i = 1; i < 14; i++) pen.stroke(M.PAINT, [point(i / 14, 0), point(i / 14, 1)], .055, chalk, .009, 35 + i, 40 + (i * 7 % 9))
  pen.stroke(M.PAINT, [point(.36, .74), point(.97, .74)], .09, 0xc99a22, .01, 52, 36)
  for (const t of [.12, .47]) {
    const [x, z] = point(t, .1)
    pen.stroke(M.PAINT, [[x - 1.2, z - .85], [x + 1.6, z - .85]], .09, 0xc99a22, .01, 53, 36)
    pen.stroke(M.PAINT, [[x - 1.2, z + .85], [x + 1.6, z + .85]], .09, 0xc99a22, .01, 54, 36)
    pen.stroke(M.PAINT, Array.from({ length: 9 }, (_, i) => [x - 1.2 - Math.sin(i * .3927) * .5, z - Math.cos(i * .3927) * .85]), .09, 0xc99a22, .01, 55, 36)
  }
  for (let i = 0; i <= 14; i++) for (const c of [.17, .58]) {
    const [x, z] = point(i / 14, c)
    pen.area(M.STEEL, x - .06, x + .06, z - .06, z + .06, 0x6a4a35, .011, 4, 70)
  }
}
