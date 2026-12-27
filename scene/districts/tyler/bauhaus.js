import { M, plane, slab, panel, wall, coping, wallPack, hvac, bollard, streetHeight } from './tyler-kit.js'
import { layer } from './ground.js'

const brick = 0x8c5a40, coal = 0x17191b
const front = plane('z', -88.2, 1)

export function bauhaus({ make, light, letters }) {
  const small = { h: 1.35, columns: 2, rows: [.5], frame: coal, room: 2, lit: 80, depth: .24, sill: M.STONE }
  const door = { w: 4, h: 3.5, columns: 4, rows: [.25, .5, .75], frame: 0x24282a, room: 2, lit: 100, depth: .22, bar: .06, edge: .08 }
  const openings = []
  ;[-43.6, -38.4, -33.2].forEach((u, i) => openings.push({ ...door, u, y: 15.3, seed: 400 + i }))
  openings.push({ u: -27.6, y: 15.32, w: 1.9, h: 2.45, columns: 2, frame: coal, room: 2, lit: 100, depth: .3, edge: .09, seed: 9 })
  for (let i = 0; i < 9; i++) openings.push({ ...small, u: -44.4 + i * 5.3, y: 19.35, w: 2.2, seed: 410 + i })
  for (let i = 0; i < 5; i++) openings.push({ ...small, u: -23 + i * 4.55, y: 16.3, w: 1.5, seed: 424 + i })
  openings.push({ u: 1.6, y: 15.2, w: 3.2, h: 3.5, fill: M.RIBBED, fillTint: 0x92968f, fillWear: 25, frame: 0x4b5051, seed: 8 })
  wall(make, front, { from: -46.8, to: 6.3, bottom: 14, top: eaves, kind: M.BRICK, tint: brick, seed: 111, wear: 62, openings })
  for (let u = -46.8; u < 6; u += 5.3) slab(make, front, M.BRICK, u, u + .42, 14, eaves - .3, 0, .09, brick, 112, 60)
  slab(make, front, M.CONCRETE, -46.8, 6.3, 14, 15.42, 0, .04, 0x8f8878, 5, 80)
  slab(make, front, M.BRICK, -46.8, 6.3, eaves - .3, eaves, 0, .12, brick, 113, 60)
  for (let i = 0; i < 20; i++) letters.write('BAUHAUS BREW LABS'[i] ?? ' ', [-19.4 + i * 1.12, 21.5, front.point(0, 0, .02)[2]], [1, 0, 0], [0, 1, 0], 'WM'.includes('BAUHAUS BREW LABS'[i]) ? .86 : .62, .78, 0x1d1a18, { depth: .1, weight: 500, family: 'Futura, "Century Gothic", sans-serif' })
  glassSlope(make)
  awning(make, light)
  for (const u of [-24.2, -10.6, .2]) {
    const z = front.point(0, 0, 0)[2]
    make.tube(M.PLAIN, [[u, 22.1, z], [u, 22.35, z + .4], [u, 22.25, z + .95]], .02, coal, 6)
    make.tube(M.PLAIN, [[u, 22.25, z + .95], [u, 22.05, z + .95]], t => .05 + .16 * t, coal, 12)
    make.disk(M.GLOW, [u, 22.07, z + .95], .14, 0xffdfb0, 10, 1, -1, 60)
    light.lamp([u, 21.95, z + 1], 0xffc98d, 40, 14, [0, -1, -.25], 0)
  }
  roofline(make)
  rear(make, light)
  frontYard(make, letters)
}

const eaves = 22.55, crestZ = -90.4, crestY = 26.05

function glassSlope(make) {
  const z0 = front.point(0, 0, -.1)[2], x0 = -46.8, x1 = 6.3
  const at = (x, t, d = 0) => [x, eaves + (crestY - eaves) * t + d * .46, z0 + (crestZ - z0) * t + d * .88]
  make.face(M.GLASS, [at(x0, 0), at(x1, 0), at(x1, 1), at(x0, 1)], 0x5a666c, 7, 2, 60, [0, .46, .888])
  for (let i = 0; i <= 44; i++) {
    const x = x0 + (x1 - x0) * i / 44
    make.beam(M.PLAIN, at(x, 0, .02), at(x, 1, .02), .055, .07, 0x202325)
  }
  for (const t of [0, .5, 1]) make.beam(M.PLAIN, at(x0, t, .03), at(x1, t, .03), .07, .09, 0x202325)
  make.face(M.BRICK, [[x1, eaves, z0], [x1, eaves, crestZ], [x1, crestY, crestZ]], brick, 113, 50, 0, [1, 0, 0])
  make.box(M.BRICK, x0 - .05, x0 + .3, eaves - 1, crestY + .1, crestZ - .4, z0, brick, 114, 70)
  for (const [x, w] of [[2.1, 1.5], [4.6, 1.3]]) {
    make.box(M.BRICK, x, x + w, eaves - .4, 27.4, z0 - 1.75, z0 - .05, brick, 115, 85)
    make.box(M.STONE, x - .08, x + w + .08, 27.4, 27.56, z0 - 1.83, z0 + .03, 0xa79d8a, 7, 70)
    make.box(M.PLAIN, x + .3, x + w - .3, 27.56, 27.6, z0 - 1.4, z0 - .4, 0x15120f)
  }
}

function awning(make, light) {
  const z = front.point(0, 0, 0)[2]
  make.box(M.STEEL, -44.2, -24.6, 18.95, 19.05, z, z + 1.7, 0x33383a, 4, 25)
  make.box(M.STEEL, -44.2, -24.6, 18.82, 19.05, z + 1.62, z + 1.7, 0x33383a, 4, 25)
  for (let x = -44; x < -24; x += 3.2) {
    make.beam(M.STEEL, [x, 18.95, z + 1.5], [x, 20.1, z + .02], .03, .03, 0x33383a, 3)
    make.disk(M.GLOW, [x + 1.6, 18.94, z + .9], .08, 0xffdcae, 10, 1, -1, 70)
  }
  for (const x of [-40.8, -34, -27.4]) light.lamp([x, 18.85, z + 1], 0xffc98d, 22, 11, [0, -1, .1], -.1)
}

function roofline(make) {
  const z0 = -103.1, z1 = crestZ, y1 = crestY, y0 = 23.5
  const at = (x, z, d = 0) => [x, y0 + (y1 - y0) * (z - z0) / (z1 - z0) + d, z]
  make.face(M.MEMBRANE, [at(-46.6, z1), at(6.1, z1), at(6.1, z0), at(-46.6, z0)], 0x4c4e50, 6, 0, 0, [0, 1, 0])
  for (const [x, z] of [[-41, -94], [-17, -93.6], [3.4, -92.6], [-31, -98]]) hvac(make, x, at(0, z)[1], z, 1.7, 1.3, 1.4)
  make.box(M.RIBBED, -24.6, -23.2, 24, 25.7, -96, -94.6, 0x9a4a30, 4, 45)
  for (const [x, z, h, r] of [[-11, -94.4, 2.6, .22], [-10.2, -94.4, 2.2, .14], [-36, -96, 1.5, .12]]) {
    const y = at(0, z)[1]
    make.drum(M.STEEL, x, y, y + h, z, r, 0xb6b9b6, 12, 3, 12)
    make.tube(M.STEEL, [[x, y + h + .1, z], [x, y + h + .4, z]], t => r * 1.8 * (1 - t) + .02, 0xb6b9b6, 12)
  }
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
    from: -103, to: -88.2, bottom: 13.8, top: 23.5, kind: M.BRICK, tint: brick, seed: 115, wear: 75,
    openings: [{ ...steel, u: -101, y: 18.7, w: 4, h: 2.6, seed: 440 }, { ...steel, u: -94.6, y: 18.7, w: 4, h: 2.6, seed: 441 }],
  })
  patioFront(make)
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
  make.box(M.RIBBED, -39.4, -36.2, g, g + 1.05, -88, -85.9, 0x4e5355, 5, 20)
  make.box(M.WOOD, -39.5, -36.1, g + 1.05, g + 1.11, -88.05, -85.8, 0xa6794b, 5)
  for (const x of [-20, -15.4, 1.6, 5.8]) bollard(make, x, -87.2)
  for (let i = 0; i < 5; i++) {
    const x = -33.7 + i * .72
    make.tube(M.STEEL, [[x, g, -87.1], [x, g + .82, -87.1], [x + .1, g + .9, -87.1], [x + .38, g + .9, -87.1], [x + .48, g + .82, -87.1], [x + .48, g, -87.1]], .025, 0x2d3032, 8)
  }
}

function patioFront(make) {
  const site = plane('x', -46.8, -1)
  const open = { columns: 4, rows: [.25, .5, .75], frame: 0x24282a, room: 2, lit: 100, depth: .25, bar: .06 }
  wall(make, site, {
    from: -103, to: -88.2, bottom: 13.8, top: 25.2, kind: M.BRICK, tint: brick, seed: 116, wear: 60,
    openings: [
      { ...open, u: -101.8, y: 15.3, w: 3.9, h: 4, seed: 442 },
      { ...open, u: -97.2, y: 15.3, w: 3.9, h: 4, seed: 443 },
      { u: -91.4, y: 15.3, w: 1.1, h: 2.3, fill: M.PLAIN, fillTint: 0xd4581c, frame: 0x17181a, edge: .08, seed: 3 },
    ],
  })
  slab(make, site, M.WOOD, -102.2, -92.9, 19.75, 20.95, 0, .05, 0x8a6a4c, 5)
  slab(make, site, M.STEEL, -102.2, -92.9, 19.5, 19.76, 0, .16, 0x5b4337, 5, 60)
  paintedHouse(make, site)
}

function paintedHouse(make, site) {
  const shape = (points, tint, d) => make.face(M.PAINT, points.map(([u, y]) => site.point(u, y, d)), tint, points[0][1] * 40 & 255, 12, 0, site.normal)
  const outline = (points, width, tint, d) => points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], length = Math.hypot(q[0] - p[0], q[1] - p[1])
    const nu = -(q[1] - p[1]) / length * width / 2, ny = (q[0] - p[0]) / length * width / 2
    shape([[p[0] - nu, p[1] - ny], [p[0] + nu, p[1] + ny], [q[0] + nu, q[1] + ny], [q[0] - nu, q[1] - ny]], tint, d)
  })
  const green = 0x2f7d57, orange = 0xe0641f, black = 0x17181a, red = 0xa8392a
  const field = [[-92.7, 15.4], [-88.4, 15.4], [-88.4, 21.4], [-90.5, 23], [-92.7, 21.4]]
  shape([[-92.7, 15.4], [-91.6, 15.4], [-91.6, 21.4], [-92.7, 21.4]], green, .012)
  shape([[-90.1, 15.4], [-88.4, 15.4], [-88.4, 21.4], [-90.1, 21.4]], red, .012)
  shape([[-92.7, 21.4], [-88.4, 21.4], [-90.5, 23]], green, .012)
  outline(field, .12, black, .02)
  const house = [[-91.7, 15.4], [-90, 15.4], [-90, 18.1], [-89.7, 18.1], [-90.85, 19.2], [-92, 18.1], [-91.7, 18.1]]
  shape([[-91.7, 17.6], [-90, 17.6], [-90, 18.1], [-91.7, 18.1]], orange, .016)
  shape([[-92, 18.1], [-89.7, 18.1], [-90.85, 19.2]], orange, .016)
  outline(house, .1, black, .024)
  slab(make, site, M.PLAIN, -92, -89.7, 19.45, 20.85, .02, .12, 0xe59a26, 3)
  outline([[-92, 19.45], [-89.7, 19.45], [-89.7, 20.85], [-92, 20.85]], .09, black, .13)
  const wheel = Array.from({ length: 21 }, (_, i) => site.point(-90.55 + Math.cos(i * .31416) * .56, 21.75 + Math.sin(i * .31416) * .56, .05))
  make.tube(M.PLAIN, wheel, .045, orange, 6)
  for (let i = 0; i < 4; i++) make.beam(M.PLAIN, site.point(-90.55 + Math.cos(i * .785) * .55, 21.75 + Math.sin(i * .785) * .55, .05), site.point(-90.55 - Math.cos(i * .785) * .55, 21.75 - Math.sin(i * .785) * .55, .05), .04, .03, orange)
}

export function patio({ make, light, letters }) {
  const orange = 0xd9601f
  const tables = [[-49, -79.6], [-49, -83.2], [-49, -86.4], [-49.6, -90.6], [-49.6, -94], [-49.6, -97.4], [-49.6, -100.8], [-61.6, -83.6], [-61.6, -87.2], [-61.6, -96]]
  tables.forEach(([x, z], i) => picnic(make, x, z, i % 3 === 1 ? 0x2f6fa3 : orange))
  for (let i = 0; i < 6; i++) picnic(make, -43 + i * 3.6, -110.6 + (i % 2) * 2.7, i % 2 ? 0xe0ad10 : orange)
  for (const [x, z] of [[-47.4, -79], [-62.6, -91], [-47.4, -103]]) for (let i = 0; i < 6; i++) {
    const across = x < -55 ? -47.4 : -62.6
    festoon(make, [x, 20.6, z + (i - 2.5) * .12], [across, 20.4, -79.6 - i * 4.6], 1.05, 19)
  }
  for (const z of [-82, -89.5, -97]) light.lamp([-55, 19.2, z], 0xffbd74, 34, 15, [0, -1, 0], -.6)
  for (const [x, z] of [[-62, -91.4], [-62, -100.5], [-48, -103]]) heater(make, x, z)
  const g = streetHeight(-62.8, -84)
  make.box(M.WOOD, -63, -62.85, g, g + 1.15, -103.2, -78.6, 0x8f653b, 4)
  for (let z = -103; z < -78; z += 2.4) make.box(M.STEEL, -63.05, -62.95, g - .1, g + 1.2, z - .04, z + .04, 0x2a2c2d, 5, 30)
  cornhole(make, -44, -105.4)
  letters.write('B·H·S', [-46.93, 20.15, -90.85], [0, 0, 1], [0, 1, 0], 1.95, .86, 0x17181a, { depth: .012, weight: 800, family: 'Futura, "Century Gothic", sans-serif' })
  letters.write('Geschmackvolles Bier & Flüssigkeit', [-46.86, 20.35, -97.55], [0, 0, 1], [0, 1, 0], 8.4, .72, 0x4a1f38, { depth: .012, weight: 400, family: '"Snell Roundhand", "Brush Script MT", cursive', wear: 5 })
  ladder(make, -60.6, -99.8)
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

function ladder(make, x, z) {
  const y = streetHeight(x, z), yellow = 0xe3b414
  for (const s of [-1, 1]) for (const k of [-1, 1]) make.beam(M.STEEL, [x + k * .42, y, z + s * .75], [x + k * .24, y + 3.1, z + s * .06], .07, .04, yellow, 4, undefined, 15)
  for (let i = 1; i < 9; i++) make.beam(M.STEEL, [x - .42 + i * .02, y + i * .34, z + .75 - i * .076], [x + .42 - i * .02, y + i * .34, z + .75 - i * .076], .07, .03, yellow, 4, undefined, 20)
  make.box(M.STEEL, x - .3, x + .3, y + 3.1, y + 3.16, z - .14, z + .14, yellow, 4, 15)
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
