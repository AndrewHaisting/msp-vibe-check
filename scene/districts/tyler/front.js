import { M, plane, slab, panel, wall, coping, drainpipe, wallPack, gooseneck, bollard, streetHeight, lowest } from './tyler-kit.js'

const tan = 0xa98556, brown = 0x927148, orange = 0xb27a45, red = 0x683327, cream = 0xb09363, lime = 0xbdb39d, coal = 0x17191b
const street = plane('z', 0, 1)

function roof(make, x0, x1, z0, z1, y, tint) {
  make.box(M.MEMBRANE, x0 + .3, x1 - .3, y - .5, y - .35, z0 + .3, z1 - .3, tint, 4)
}

function shellWalls(make, sites, options) {
  for (const [site, from, to] of sites) wall(make, site, { from, to, ...options })
}

export function livefront({ make, light, letters }) {
  const steel = { columns: 3, rows: [.5], frame: coal, room: 1, lit: 78, depth: .26, sill: M.STONE }
  wall(make, street, {
    from: -47.4, to: -37.8, bottom: 13.4, top: 23.5, kind: M.BRICK, tint: orange, seed: 21, wear: 45,
    openings: [
      { u: -45.4, y: 15.6, w: 1.35, h: 2.75, columns: 1, rows: [.5], frame: coal, room: 1, lit: 80, sill: M.STONE, seed: 4 },
      { u: -41.9, y: 14.2, w: 3.3, h: 3.5, columns: 3, rows: [.72], frame: coal, room: 1, lit: 95, seed: 8, depth: .5 },
      { u: -42.9, y: 19.5, w: 2.1, h: 2.35, columns: 2, rows: [.34, .67], frame: coal, room: 1, lit: 60, sill: M.STONE, seed: 5 },
    ],
  })
  const openings = []
  const pitch = 5.4
  for (let i = 0; i < 7; i++) {
    const u = -37.8 + .9 + i * pitch
    openings.push({ ...steel, u, y: 19.35, w: 3.6, h: 2.35, seed: 30 + i })
    if (i !== 2) openings.push({ ...steel, u, y: 15.35, w: 3.6, h: 2.6, seed: 50 + i })
  }
  const door = -37.8 + .9 + 2 * pitch
  openings.push({ u: door + .1, y: 14.75, w: 3.4, h: 3.2, open: true, depth: 1.1, lining: M.PLAIN, liningTint: 0x15223f })
  wall(make, street, { from: -37.8, to: 0, bottom: 13.4, top: 23.3, kind: M.BRICK, tint: brown, seed: 34, wear: 55, openings })
  for (let i = 0; i <= 7; i++) {
    const u = -37.8 + i * pitch - (i === 7 ? .3 : i ? .15 : 0)
    slab(make, street, M.BRICK, u, u + .3, 14, 23.05, 0, .1, brown, 36, 60)
  }
  slab(make, street, M.STONE, -37.8, 0, 18.62, 18.8, 0, .07, lime, 5, 60)
  slab(make, street, M.CONCRETE, -37.8, 0, 13.4, 14.62, 0, .05, 0x8c8576, 8, 70)
  coping(make, street, -47.4, -37.8, 23.5, 0x44474a)
  slab(make, street, M.STONE, -37.8, 0, 23.3, 23.46, -.34, .08, lime, 9, 55)
  slab(make, street, M.BRICK, -37.6, -35.6, 23.3, 24.4, -.9, -.1, brown, 9, 90)
  entrance(make, light, door + .1, letters)
  roof(make, -47.1, -37.8, -34.4, 0, 23.4, 0xcfcbbf)
  roof(make, -37.8, -17.6, -29, 0, 23, 0x8b8272)
  roof(make, -17.6, 0, -37.3, 0, 22.6, 0x8b8272)
  drainpipe(make, -37.95, .07, 14.1, 23.4)
  drainpipe(make, -.12, .07, 13.9, 23.2)
  wallPack(make, light, -46.6, 19.2, .02, [0, 0, 1])
  for (const x of [-36.7, -20.6, -4.4]) gooseneck(make, light, x + .7, 18.5, .1, 1, x !== -20.6)
  slab(make, street, M.STEEL, -46.95, -46.55, 15.3, 16.05, .02, .24, 0x74797a, 2, 20)
  make.tube(M.STEEL, [[-46.75, 16.05, .12], [-46.75, 19.9, .12], [-46.75, 19.9, -.1]], .03, 0x777a78, 7, 2, 20)
  slab(make, street, M.STEEL, -1.5, -1.05, 15.1, 15.9, .02, .22, 0x6d7372, 4, 35)
  make.tube(M.STEEL, [[-1.28, 15.9, .1], [-1.28, 21.8, .1]], .028, 0x777a78, 7, 2, 20)
  livefrontRear(make, light)
}

function entrance(make, light, u, letters) {
  const w = 3.4, sill = 14.75, back = -1.1
  const site = plane('z', back, 1)
  panel(make, site, M.PLAIN, u, u + w, sill, sill + 3.2, 0, 0x15223f)
  wall(make, site, {
    from: u + .08, to: u + w - .08, bottom: sill, top: sill + 3.12, kind: M.PLAIN, tint: 0x101417, depth: .08,
    openings: [
      { u: u + .16, y: sill + .12, w: .72, h: 2.86, columns: 1, rows: [.76], frame: 0x0e1012, room: 1, lit: 100, seed: 91 },
      { u: u + .96, y: sill + .04, w: 1.48, h: 2.28, columns: 2, frame: 0x0e1012, room: 1, lit: 100, seed: 91, edge: .07, bar: .1 },
      { u: u + .96, y: sill + 2.4, w: 1.48, h: .58, frame: 0x0e1012, room: 1, lit: 100, seed: 91 },
      { u: u + 2.52, y: sill + .12, w: .72, h: 2.86, columns: 1, rows: [.76], frame: 0x0e1012, room: 1, lit: 100, seed: 91 },
    ],
  })
  make.tube(M.STEEL, [[u + 1.62, sill + .82, back + .12], [u + 1.62, sill + 1.42, back + .12]], .014, 0xb9bcbc, 8)
  make.tube(M.STEEL, [[u + 1.78, sill + .82, back + .12], [u + 1.78, sill + 1.42, back + .12]], .014, 0xb9bcbc, 8)
  make.box(M.CONCRETE, u, u + w, sill - .3, sill, back - .1, .02, 0xa39d90, 5, 30)
  make.box(M.WOOD, u, u + w, sill + 3.06, sill + 3.2, back, .02, 0x9b6a38, 4)
  for (const x of [u + .8, u + 2.6]) make.disk(M.GLOW, [x, sill + 3.05, -.5], .07, 0xffe3b8, 12, 1, -1, 70)
  light.lamp([u + w / 2, sill + 2.9, -.25], 0xffcf95, 14, 7, [0, -1, .35], -.2)
  const rise = (sill - streetHeight(u + 1.7, 1.6)) / 4
  for (let i = 0; i < 4; i++) {
    const top = sill - rise * i
    make.box(M.CONCRETE, u - .3, u + w + .3, 13.3, top, .02 + (i ? .9 + (i - 1) * .34 : 0), .92 + i * .34, 0xaaa496, 11 + i, 45)
    make.box(M.PLAIN, u - .29, u + w + .29, top, top + .004, .86 + i * .34, .915 + i * .34, 0x57544d)
  }
  for (const x of [u - .16, u + w + .16]) {
    const y0 = sill + .92, y1 = sill - rise * 4 + .92
    make.tube(M.STEEL, [[x, sill, .3], [x, y0, .3], [x, y0, .9], [x, y1, 2.05], [x, y1, 2.32], [x, y1 - .3, 2.32]], .021, coal, 10)
    make.tube(M.STEEL, [[x, sill - rise * 3 - .06, 1.85], [x, y1 + .1, 1.85]], .021, coal, 10)
    for (const [y, z] of [[sill, .3], [sill - rise * 3, 1.85]]) make.drum(M.STEEL, x, y, y + .012, z, .06, 0x33373a, 12)
    make.tube(M.STEEL, [[x, sill + .5, .3], [x, sill + .5, .9], [x, sill - rise * 3 + .5, 1.85]], .014, coal, 8)
  }
  slab(make, street, M.PLAIN, u - .05, u + w + .05, 17.98, 18.56, .05, .16, 0x15223f, 1)
  livefrontMark(make, letters, u + w / 2, 18.27)
  letters.write('1229', [u + w + .98, 16.75, .012], [1, 0, 0], [0, 1, 0], .72, .3, 0xe9e6dc, { depth: .02 })
}

function livefrontMark(make, letters, x, y) {
  letters.write('LIVEFRONT', [x, y, .165], [1, 0, 0], [0, 1, 0], 2.6, .32, 0xffffff, { depth: .03, glow: 45, weight: 600 })
  make.beam(M.GLOW, [x - 1.28, y - .2, .19], [x + 1.36, y + .2, .19], .02, .035, 0xff9a4d, 3, [0, 0, 1])
}

function livefrontRear(make, light) {
  const steel = { columns: 3, rows: [.68], frame: coal, room: 1, lit: 70, depth: .24, sill: M.STONE }
  const rear = plane('z', -37.3, -1)
  wall(make, rear, {
    from: -15.3, to: 0, bottom: 13.6, top: 22.6, kind: M.BRICK, tint: tan, seed: 61, wear: 70,
    openings: [
      { ...steel, u: -14.1, y: 15.7, w: 3.3, h: 2.4, seed: 71 }, { ...steel, u: -9.6, y: 15.7, w: 3.3, h: 2.4, seed: 72 },
      { ...steel, u: -14.1, y: 19.2, w: 3.3, h: 2.1, seed: 73 }, { ...steel, u: -9.6, y: 19.2, w: 3.3, h: 2.1, seed: 74 },
      { ...steel, u: -4.6, y: 19.2, w: 3.3, h: 2.1, seed: 75 },
      { u: -4.6, y: 14.6, w: 3, h: 3.2, fill: M.RIBBED, fillTint: 0x8f9492, columns: 1, rows: 1, frame: 0x55595a, seed: 3 },
    ],
  })
  coping(make, rear, -15.3, 0, 22.6, 0xc9c8c1)
  const notch = plane('z', -29, -1)
  const long = []
  for (let i = 0; i < 5; i++) {
    long.push({ ...steel, u: -41.2 + i * 4.7, y: 15.6, w: 3.4, h: 2.5, seed: 80 + i })
    long.push({ ...steel, u: -41.2 + i * 4.7, y: 19.3, w: 3.4, h: 2.1, seed: 90 + i })
  }
  long[4] = { u: -31.8, y: 14.55, w: 3.4, h: 3.5, columns: 3, rows: [.74], frame: coal, room: 1, lit: 100, seed: 91 }
  wall(make, notch, { from: -42.5, to: -17.5, bottom: 13.6, top: 23.2, kind: M.BRICK, tint: tan, seed: 63, wear: 75, openings: long })
  coping(make, notch, -42.5, -17.5, 23.2)
  wall(make, plane('z', -34.5, -1), { from: -47.2, to: -42.4, bottom: 13.6, top: 23.3, kind: M.BRICK, tint: orange, seed: 65, wear: 80, openings: [{ ...steel, u: -46.1, y: 19.2, w: 2.2, h: 2.2, columns: 2, seed: 99 }] })
  wall(make, plane('x', -42.45, 1), { from: -34.5, to: -29, bottom: 13.6, top: 23.3, kind: M.BRICK, tint: orange, seed: 66, wear: 70 })
  wall(make, plane('x', -17.5, -1), { from: -33.2, to: -29, bottom: 13.6, top: 23, kind: M.BRICK, tint: tan, seed: 67, wear: 70 })
  wall(make, plane('z', -33.2, -1), { from: -17.5, to: -15.3, bottom: 13.6, top: 23, kind: M.BRICK, tint: tan, seed: 67, wear: 70 })
  wall(make, plane('x', -15.3, -1), { from: -37.3, to: -33.2, bottom: 13.6, top: 22.6, kind: M.BRICK, tint: tan, seed: 68, wear: 70 })
  wall(make, plane('x', 0, 1), {
    from: -37.3, to: -14, bottom: 13.6, top: 22.6, kind: M.BRICK, tint: tan, seed: 69, wear: 85,
    openings: [
      { ...steel, u: -35.4, y: 15.7, w: 3.2, h: 2.3, seed: 102 }, { ...steel, u: -29.6, y: 15.7, w: 3.2, h: 2.3, seed: 103 },
      { ...steel, u: -23.8, y: 19.2, w: 3.2, h: 2.1, seed: 104 }, { ...steel, u: -35.4, y: 19.2, w: 3.2, h: 2.1, seed: 105 },
      { u: -19.6, y: 14.4, w: 1.1, h: 2.2, fill: M.STEEL, fillTint: 0x5b6163, fillWear: 25, frame: 0x44494b, seed: 7 },
    ],
  })
  wall(make, plane('x', -47.1, -1), { from: -34.5, to: 0, bottom: 13.5, top: 23.5, kind: M.BRICK, tint: orange, seed: 70, wear: 65, openings: [{ ...steel, u: -30, y: 15.6, w: 3.4, h: 2.6, seed: 106 }, { ...steel, u: -20, y: 15.6, w: 3.4, h: 2.6, seed: 107 }, { ...steel, u: -10, y: 15.6, w: 3.4, h: 2.6, seed: 108 }] })
  coping(make, plane('x', 0, 1), -37.3, -14, 22.6, 0xc9c8c1)
  const canopy = 18.05
  make.box(M.PLAIN, -32.4, -27.8, canopy, canopy + .22, -31.3, -29, coal)
  make.box(M.WOOD, -32.3, -27.9, canopy - .03, canopy, -31.2, -29.05, 0xa06f3b, 6)
  for (const x of [-32.2, -28]) make.tube(M.STEEL, [[x, canopy + .15, -31.1], [x, canopy + 1.6, -29.02]], .015, coal, 6)
  for (const x of [-31.4, -30.1, -28.8]) make.disk(M.GLOW, [x, canopy - .04, -30.2], .07, 0xffe3b8, 12, 1, -1, 70)
  light.lamp([-30.1, 17.8, -30.6], 0xffcf95, 22, 11, [0, -1, -.25], -.2)
  wallPack(make, light, -7.4, 18.6, -37.32, [0, 0, -1])
  wallPack(make, light, -44.8, 18.8, -34.52, [0, 0, -1])
  for (const x of [-37.5, -22.4]) {
    gooseneck(make, light, x, 18.55, -29, -1, false)
    light.lamp([x, 18.3, -29.7], 0xffc98a, 24, 12, [0, -1, -.45], -.1)
  }
  for (const [x, z] of [[-45.5, -40.9], [-34.6, -40.9], [-22, -39.4], [-14.2, -41.2]]) pathLight(make, light, x, z)
  wallPack(make, light, .02, 18.4, -25.5, [1, 0, 0])
  make.tube(M.STEEL, [[.1, 13.9, -26.8], [.1, 22.4, -26.8]], .05, 0x6b675d, 8, 3, 45)
  slab(make, plane('x', 0, 1), M.STEEL, -28.4, -27.6, 15.1, 16.4, .01, .25, 0x7b807f, 8, 20)
  for (const u of [-28.2, -27.8]) make.tube(M.STEEL, [[.12, 16.4, u], [.12, 20.4, u]], .025, 0x858885, 7)
}

function pathLight(make, light, x, z) {
  const y = streetHeight(x, z)
  make.box(M.PLAIN, x - .07, x + .07, y - .05, y + .92, z - .07, z + .07, coal)
  make.box(M.GLOW, x - .055, x + .055, y + .8, y + .87, z - .075, z + .075, 0xffd9a0, 1, 60, 45)
  light.lamp([x, y + .84, z], 0xffc98a, 5, 6, [0, -1, 0], -.35)
}

function satelliteDish(make) {
  const x = 6.12, y = 17.55, z = .5
  make.tube(M.STEEL, [[x, y - .3, .06], [x, y - .3, .3], [x, y, .38]], .022, 0x9fa3a2, 8)
  make.tube(M.STEEL, [[x, y, .4], [x - .02, y + .03, z]], t => .04 + .3 * t, 0xc4c6c1, 20, 3, 25)
  make.disk(M.STEEL, [x - .02, y + .03, z], .34, 0xb9bbb6, 20, 3, 1, 25)
  make.tube(M.STEEL, [[x, y - .3, z], [x - .05, y - .2, z + .42]], .012, 0x8a8d8b, 6)
  make.box(M.PLAIN, x - .1, x, y - .24, y - .14, z + .38, z + .48, 0xd6d6cf)
}

export function passage({ make, light, letters }) {
  const four = { columns: 4, rows: 1, frame: 0x222628, depth: .3, room: 0, lit: 45, bar: .07 }
  const openings = [{ u: .6, y: 13.2, w: 5.4, h: 5.05, open: true, depth: .5 }]
  for (let i = 0; i < 5; i++) openings.push({ ...four, u: .75 + i * 4.18, y: 19.55, w: 3.15, h: 1.95, seed: 120 + i })
  openings.push({ u: 7.1, y: 14.82, w: 2.7, h: 3.0, open: true, depth: .42, lining: M.GRANITE, liningTint: 0x4b2a22 })
  for (let i = 0; i < 3; i++) openings.push({ ...four, u: 11.15 + i * 3.55, y: 15.85, w: 2.95, columns: 5, h: 1.95, seed: 130 + i })
  wall(make, street, { from: 0, to: 21.8, bottom: 13.2, top: 23, kind: M.BRICK, tint: cream, seed: 41, wear: 35, openings })
  slab(make, street, M.STONE, .5, 21.1, 21.5, 21.72, -.2, .09, lime, 5, 45)
  slab(make, street, M.STONE, .5, 21.1, 19.28, 19.55, -.28, .1, lime, 6, 60)
  for (let i = 0; i < 6; i++) {
    const u0 = i ? .75 + (i - 1) * 4.18 + 3.15 : .5, u1 = i === 5 ? 21.1 : .75 + i * 4.18
    slab(make, street, M.STONE, u0, u1, 19.55, 21.5, 0, .06, lime, 11 + i, 35)
  }
  slab(make, street, M.STONE, .3, 21.1, 18.12, 18.34, -.1, .1, lime, 7, 55)
  slab(make, street, M.STONE, 10.85, 21.1, 15.6, 15.85, -.28, .1, lime, 8, 55)
  for (let i = 0; i < 4; i++) {
    const u0 = i ? 11.15 + (i - 1) * 3.55 + 2.95 : 10.85, u1 = i === 3 ? 21.1 : 11.15 + i * 3.55
    slab(make, street, M.STONE, u0, u1, 15.85, 17.8, 0, .06, lime, 14 + i, 35)
  }
  slab(make, street, M.STONE, 10.85, 21.1, 17.8, 18.12, 0, .06, lime, 19, 35)
  slab(make, street, M.GRANITE, 6.05, 7.1, 13.6, 18.12, 0, .07, 0x53302a, 2)
  slab(make, street, M.GRANITE, 9.8, 10.85, 13.6, 18.12, 0, .07, 0x53302a, 3)
  slab(make, street, M.GRANITE, 7.1, 9.8, 17.82, 18.12, 0, .07, 0x53302a, 4)
  coping(make, street, 0, 21.8, 23, 0xd4d2c9, .1)
  const inner = plane('z', -.42, 1)
  wall(make, inner, {
    from: 7.1, to: 9.8, bottom: 14.82, top: 17.82, kind: M.STEEL, tint: 0xb2b5b3, depth: .05,
    openings: [
      ...[7.18, 9.08].flatMap(u => [0, 1, 2, 3].map(i => ({ u, y: 14.94 + i * .7, w: .64, h: .64, frame: 0xaeb2b0, room: 0, lit: 100, seed: 141, edge: .025 }))),
      { u: 7.92, y: 14.88, w: 1.06, h: 2.12, frame: 0xc0c3c1, room: 0, lit: 100, seed: 141, edge: .11 },
      { u: 7.92, y: 17.06, w: 1.06, h: .62, frame: 0xaeb2b0, room: 0, lit: 100, seed: 141, edge: .03 },
    ],
  })
  satelliteDish(make)
  letters.write('1227', [8.45, 17.35, -.36], [1, 0, 0], [0, 1, 0], .4, .17, 0xf2f0e8, { depth: .01 })
  slab(make, street, M.PLAIN, 7.05, 9.85, 17.86, 18.3, .08, .12, 0xd9d8d2)
  make.box(M.PLAIN, 8.36, 8.64, 17.93, 18.23, .12, .126, 0xd96a1f)
  letters.write('McMonigal', [7.72, 18.08, .125], [1, 0, 0], [0, 1, 0], 1.12, .18, 0x202224, { depth: .008 })
  letters.write('Architects', [9.2, 18.07, .125], [1, 0, 0], [0, 1, 0], .98, .15, 0x202224, { depth: .008 })
  make.tube(M.STEEL, [[8.86, 15.8, -.28], [8.86, 16.2, -.28]], .015, 0xd2d4d2, 8)
  for (let i = 0; i < 3; i++) {
    const top = 14.82 - i * .27
    make.box(M.CONCRETE, 6.7 - i * .32, 10.2 + i * .32, 13.3, top, -.42, .75 + i * .36, 0x9d9789, 21 + i, 55)
  }
  make.tube(M.STEEL, [[8.95, 14.8, .55], [8.95, 15.7, .55], [8.95, 15.12, 1.6], [8.95, 14.2, 1.6]], .022, 0x8d9190, 9, 3, 15)
  drive(make, light, letters)
  roof(make, 0, 9.8, -14, 0, 22.9, 0xd6d1c4)
  roof(make, 9.8, 21.8, -35.4, 0, 23.1, 0xd6d1c4)
  passageRear(make, light)
}

function drive(make, light, letters) {
  const left = plane('x', .6, 1), right = plane('x', 6, -1), top = 18.25, back = -14
  wall(make, left, {
    from: back, to: 0, bottom: 13.2, top, kind: M.BRICK, tint: 0x9d8052, seed: 44, wear: 90,
    openings: [{ u: -10.2, y: 14.35, w: 1, h: 2.15, fill: M.STEEL, fillTint: 0x3d4547, fillWear: 30, frame: 0x2d3334, seed: 6 }],
  })
  wall(make, right, { from: back, to: 0, bottom: 13.2, top, kind: M.BRICK, tint: 0x9d8052, seed: 45, wear: 95 })
  for (const [site, u] of [[left, .6], [right, 6]]) {
    const guard = u < 3 ? [u, u + .14] : [u - .14, u]
    make.box(M.CONCRETE, guard[0], guard[1], 13.3, 14.62, back, -.1, 0x908a7d, 7, 85)
    for (const z of [.02, back + .15]) make.box(M.STEEL, guard[0], guard[1], 14, 15.5, z - .16, z + .02, 0xe0ad10, 5, 40)
  }
  make.face(M.CONCRETE, [[.6, top, back], [6, top, back], [6, top, 0], [.6, top, 0]], 0x8b877d, 9, 60, 60)
  for (let z = -1.6; z > back; z -= 2.45) {
    make.box(M.STEEL, .6, 6, top - .42, top - .4, z - .1, z + .1, 0x5a4a40, 9, 55)
    make.box(M.STEEL, .6, 6, top - .4, top, z - .012, z + .012, 0x5a4a40, 9, 55)
    for (const x of [.62, 5.86]) make.box(M.STEEL, x, x + .12, top - .62, top - .42, z - .12, z + .12, 0x54463c, 9, 55)
  }
  make.tube(M.STEEL, [[1, top - .5, 0], [1, top - .5, back]], .055, 0x8a2f25, 8, 3, 30)
  for (let z = -1.2; z > back; z -= 3) make.tube(M.STEEL, [[1, top - .5, z], [1, top - .62, z]], .02, 0x9b8350, 6)
  make.tube(M.STEEL, [[5.7, top - .16, 0], [5.7, top - .16, -8], [5.7, 15.7, -8]], .022, 0x868a88, 7)
  make.box(M.STEEL, 5.82, 6, 15, 15.7, -8.25, -7.75, 0x7b807f, 2, 25)
  for (const z of [-3.6, -7.3, -11]) {
    make.box(M.PLAIN, 3.05, 3.55, top - .5, top - .42, z - .62, z + .62, 0x3c3f40)
    make.box(M.GLOW, 3.1, 3.5, top - .53, top - .5, z - .58, z + .58, 0xf6f1de, 1, 85, 42)
    light.lamp([3.3, top - .62, z], 0xffedd0, 13, 9.5, [0, -1, 0], -.65)
  }
  slab(make, street, M.STEEL, 1.5, 5.1, 17.86, 18.1, .1, .13, 0xe3b715, 3, 25)
  letters.write('CLEARANCE 12 FT', [3.3, 17.98, .134], [1, 0, 0], [0, 1, 0], 2.7, .15, 0x17181a, { depth: .006 })
  for (const x of [1.6, 5]) make.tube(M.STEEL, [[x, 18.1, .115], [x, 18.4, .115]], .008, 0x55585a, 5)
}

function passageRear(make, light) {
  const steel = { columns: 3, rows: [.66], frame: coal, room: 0, lit: 40, depth: .2, sill: M.STONE }
  wall(make, plane('z', -14, -1), {
    from: 0, to: 9.8, bottom: 13.2, top: 22.9, kind: M.BRICK, tint: 0xa58354, seed: 47, wear: 80,
    openings: [{ u: .6, y: 13.2, w: 5.4, h: 5.05, open: true, depth: .3 }, { ...steel, u: 1.2, y: 19.6, w: 3.2, h: 1.9, seed: 151 }, { ...steel, u: 5.6, y: 19.6, w: 3.2, h: 1.9, seed: 152 }],
  })
  const side = []
  for (let i = 0; i < 4; i++) {
    side.push({ ...steel, u: -34 + i * 5, y: 19.3, w: 3.2, h: 2, seed: 160 + i })
    if (i !== 1) side.push({ ...steel, u: -34 + i * 5, y: 15.8, w: 3.2, h: 2.1, seed: 170 + i })
  }
  side.push({ u: -29, y: 14.5, w: 3, h: 3.3, fill: M.RIBBED, fillTint: 0x9b9d98, frame: 0x55595a, seed: 3 })
  wall(make, plane('x', 9.8, -1), { from: -35.4, to: -14, bottom: 13.4, top: 23.1, kind: M.BRICK, tint: 0xa58354, seed: 48, wear: 75, openings: side })
  coping(make, plane('x', 9.8, -1), -35.4, -14, 23.1, 0xd4d2c9)
  coping(make, plane('z', -14, -1), 0, 9.8, 22.9, 0xd4d2c9)
  wall(make, plane('z', -35.4, -1), { from: 9.8, to: 13, bottom: 13.4, top: 23.1, kind: M.BRICK, tint: 0xa58354, seed: 49, wear: 75 })
  wall(make, plane('z', -35.4, -1), { from: 13, to: 21.8, bottom: 20.5, top: 23.1, kind: M.BRICK, tint: 0xa58354, seed: 49, wear: 60 })
  wall(make, plane('x', 21.8, 1), { from: -35.4, to: 0, bottom: 19.3, top: 23.1, kind: M.BRICK, tint: 0xa58354, seed: 50, wear: 60 })
  wallPack(make, light, 9.78, 18.7, -20.5, [-1, 0, 0])
  make.tube(M.STEEL, [[9.7, 14, -14.5], [9.7, 23, -14.5]], .055, 0x5d5a52, 8, 3, 40)
}

export function northRow({ make, light, letters }) {
  const old = { columns: 2, rows: [.5], frame: 0x2a2d2e, room: 0, lit: 35, depth: .22, sill: M.STONE }
  const openings = []
  for (const u of [-84.6, -82.1, -77.4, -74.9, -70.2, -67.7]) openings.push({ ...old, u, y: 19.2, w: 1.55, h: 2.35, seed: 180 + (u * 3 & 31) })
  for (const u of [-84.6, -77.4, -74.9]) openings.push({ ...old, u, y: 15.75, w: 1.45, h: 2.6, columns: 1, seed: 190 + (u * 3 & 31) })
  openings.push({ u: -81.6, y: 14.75, w: 1.15, h: 2.6, fill: M.STEEL, fillTint: 0x7d2f26, fillWear: 45, frame: 0x5c231c, seed: 9 })
  openings.push({ u: -70.4, y: 14.6, w: 3.4, h: 3.1, columns: 3, rows: [.72], frame: coal, room: 0, lit: 90, seed: 200, depth: .35 })
  wall(make, street, { from: -86, to: -63.2, bottom: 13.8, top: 23.2, kind: M.BRICK, tint: 0x8f6d42, seed: 71, wear: 85, openings })
  slab(make, street, M.BRICK, -86, -71, 13.8, 15.35, 0, .02, 0x57251d, 72, 60)
  slab(make, street, M.STONE, -86, -63.2, 18.85, 18.98, 0, .05, lime, 9, 80)
  coping(make, street, -86, -63.2, 23.2, 0x504a42)
  letters.write('1321', [-66.3, 17.2, .012], [1, 0, 0], [0, 1, 0], .62, .26, 0xe9e6dc, { depth: .02 })
  const garage = { columns: 5, rows: [.25, .5, .75], frame: 0x1d2021, room: 2, lit: 90, depth: .3 }
  wall(make, street, {
    from: -93.2, to: -86, bottom: 14, top: 22.6, kind: M.BRICK, tint: 0x7f5a3a, seed: 73, wear: 70,
    openings: [{ u: -91.6, y: 15, w: 4, h: 3.8, fill: M.RIBBED, fillTint: 0x767b7c, fillWear: 25, frame: 0x3a3d3e, seed: 5 }],
  })
  coping(make, street, -93.2, -86, 22.6)
  wall(make, street, {
    from: -113.4, to: -93.2, bottom: 14, top: 28, kind: M.BRICK, tint: 0x80472f, seed: 74, wear: 45,
    openings: [
      { ...garage, u: -111.9, y: 16.3, w: 4.9, h: 4.4, seed: 210 }, { ...garage, u: -99.6, y: 16.3, w: 4.9, h: 4.4, seed: 212 },
      { ...garage, u: -105.75, y: 15.45, w: 4.9, h: 5.25, columns: 4, seed: 211 },
      { ...garage, u: -111.9, y: 23.2, w: 4.9, h: 2.6, rows: [.5], seed: 213 }, { ...garage, u: -105.75, y: 23.2, w: 4.9, h: 2.6, rows: [.5], seed: 214 }, { ...garage, u: -99.6, y: 23.2, w: 4.9, h: 2.6, rows: [.5], seed: 215 },
    ],
  })
  const gable = [[-113.4, 28, 0], [-93.2, 28, 0], [-103.3, 29.3, 0]]
  make.face(M.BRICK, gable, 0x80472f, 74, 45)
  for (const [a, b] of [[gable[0], gable[2]], [gable[2], gable[1]]]) make.beam(M.STONE, [a[0], a[1] + .08, -.1], [b[0], b[1] + .08, -.1], .5, .16, lime, 4, undefined, 40)
  slab(make, street, M.STEEL, -111.9, -94.7, 21.2, 22.45, .05, .14, 0x17191b, 3, 5)
  letters.write('BLU DOT OUTLET', [-103.3, 21.83, .15], [1, 0, 0], [0, 1, 0], 12.6, .78, 0xf3f1ea, { depth: .06, glow: 38 })
  for (const x of [-110, -103.3, -96.6]) gooseneck(make, light, x, 22.75, .05, 1, x === -103.3)
  light.lamp([-103.3, 20.9, 1.6], 0xffd29c, 24, 14, [0, -1, -.1], -.1)
  brickMill(make, light, letters)
  const g = streetHeight(-103.3, 1)
  make.box(M.CONCRETE, -106.3, -100.3, g - .5, 15.45, 0, 2.4, 0xa09a8c, 5, 40)
  for (let i = 1; i < 4; i++) make.box(M.CONCRETE, -106.3, -100.3, g - .5, 15.45 - i * .1, 2.4, 2.4 + i * .34, 0xa09a8c, 5 + i, 40)
  roof(make, -113.4, -93.2, -55.1, 0, 28, 0xe2e1dc)
  roof(make, -93.2, -86, -55.1, 0, 22.6, 0x3a3b3c)
  roof(make, -86, -63.2, -76.6, 0, 23.2, 0x8b8272)
  sideWalls(make, light)
}

function brickMill(make, light, letters) {
  const steel = { frame: 0x101213, room: 0, lit: 42, depth: .24, sill: M.STONE }
  const openings = [], pitch = 4.42
  openings.push({ ...steel, u: -173.2, y: 16.2, w: 4.6, h: 3, columns: 4, rows: [.5], seed: 220 }, { ...steel, u: -173.2, y: 20.8, w: 4.6, h: 3.1, columns: 4, rows: [.5], seed: 221 })
  const posts = []
  for (let i = 0; i < 12; i++) {
    const u = -166.6 + i * pitch
    posts.push(u - .55)
    const wide = i % 3 === 0 ? 1.9 : 2.5
    openings.push({ ...steel, u: u + .7, y: 20.8, w: wide, h: 2.85, columns: 2, rows: [.5], seed: 230 + i })
    if (i === 0 || i === 5) openings.push({ u: u + .7, y: 15.75, w: 1.9, h: 3.4, columns: 2, rows: [.72], frame: 0x101213, room: 0, lit: 90, seed: 244, depth: .4 })
    else openings.push({ ...steel, u: u + .7, y: 16.4, w: wide, h: 2.8, columns: 2, rows: [.5], seed: 245 + i })
  }
  wall(make, street, { from: -175, to: -113.4, bottom: 14.2, top: 25.4, kind: M.BRICK, tint: red, seed: 81, wear: 35, openings })
  for (const u of posts) {
    slab(make, street, M.BRICK, u, u + .85, 14.2, 25, 0, .22, red, 82, 45)
    slab(make, street, M.STONE, u - .03, u + .88, 25, 25.16, 0, .26, 0xa8a08e, 3, 50)
  }
  slab(make, street, M.BRICK, -144.9, -140.6, 25.4, 28.3, -1, .24, red, 83, 45)
  slab(make, street, M.STONE, -145, -140.5, 28.3, 28.45, -1.05, .3, 0xa8a08e, 3, 50)
  for (let i = 0; i < 9; i++) slab(make, street, M.BRICK, -144.6 + i * .44, -144.38 + i * .44, 24.4, 25.3, .22, .32, red, 84, 60)
  letters.write('1331', [-142.75, 27.1, .25], [1, 0, 0], [0, 1, 0], 2.1, .85, 0xeceae2, { depth: .05, glow: 14 })
  slab(make, street, M.STONE, -165.95, -163.9, 19.3, 20.7, 0, .06, lime, 6, 40)
  slab(make, street, M.STONE, -175, -113.4, 25.4, 25.54, -.34, .06, 0xa8a08e, 7, 55)
  slab(make, street, M.PLAIN, -145, -141.6, 19.35, 19.62, .06, .9, coal)
  for (const u of [-164.9, -142.8, -125.1]) gooseneck(make, light, u, 19.9, .02, 1, true)
  for (const u of [-171, -133]) wallPack(make, light, u, 19.7, .02, [0, 0, 1], false)
  const north = []
  for (let i = 0; i < 5; i++) north.push({ ...steel, u: -26.8 + i * 5.3, y: 16.2, w: 3.4, h: 2.9, columns: 3, rows: [.5], seed: 260 + i }, { ...steel, u: -26.8 + i * 5.3, y: 20.8, w: 3.4, h: 2.9, columns: 3, rows: [.5], seed: 270 + i })
  wall(make, plane('x', -175, -1), { from: -28.3, to: .2, bottom: 13.8, top: 25.4, kind: M.BRICK, tint: red, seed: 85, wear: 35, openings: north })
  slab(make, plane('x', -175, -1), M.STONE, -28.3, .2, 25.4, 25.54, -.34, .06, 0xa8a08e, 7, 55)
  const rear = []
  for (let i = 0; i < 6; i++) rear.push({ ...steel, u: -160 + i * 5.6, y: 16.2, w: 3.2, h: 2.7, columns: 3, rows: [.5], seed: 280 + i }, { ...steel, u: -160 + i * 5.6, y: 20.8, w: 3.2, h: 2.7, columns: 3, rows: [.5], seed: 290 + i })
  wall(make, plane('z', -35.6, -1), { from: -167.4, to: -125.7, bottom: 13.8, top: 25.4, kind: M.BRICK, tint: red, seed: 86, wear: 55, openings: rear })
  wall(make, plane('x', -125.7, -1), { from: -55.1, to: -35.6, bottom: 13.8, top: 25.3, kind: M.BRICK, tint: red, seed: 87, wear: 55 })
  wall(make, plane('z', -55.1, -1), { from: -125.7, to: -113.4, bottom: 13.8, top: 25.3, kind: M.BRICK, tint: red, seed: 88, wear: 55 })
  make.face(M.BRICK, [[-167.4, 13.8, -35.6], [-175, 13.8, -28.3], [-175, 25.4, -28.3], [-167.4, 25.4, -35.6]], red, 89, 40)
  roof(make, -174.7, -125.7, -35, 0, 25.4, 0x343638)
  roof(make, -125.7, -113.4, -55.1, 0, 25.4, 0x343638)
}

function sideWalls(make, light) {
  const steel = { columns: 4, rows: [.33, .66], frame: 0x2c2f30, room: 2, lit: 60, depth: .2 }
  wall(make, plane('z', -55.1, -1), {
    from: -113.4, to: -86, bottom: 13.8, top: 28, kind: M.BRICK, tint: 0x85573a, seed: 75, wear: 80,
    openings: [{ ...steel, u: -112, y: 21, w: 5, h: 3.4, seed: 300 }, { ...steel, u: -105.6, y: 21, w: 5, h: 3.4, seed: 301 }, { ...steel, u: -99.2, y: 21, w: 5, h: 3.4, seed: 302 }, { u: -104.6, y: 14.8, w: 3.6, h: 4.1, fill: M.RIBBED, fillTint: 0x8c9190, frame: 0x3a3d3e, seed: 5 }],
  })
  wall(make, plane('x', -93.2, 1), { from: -55.1, to: 0, bottom: 22.3, top: 28, kind: M.RIBBED, tint: 0x8e9290, seed: 76, wear: 30, openings: Array.from({ length: 8 }, (_, i) => ({ ...steel, u: -53.4 + i * 6.6, y: 24, w: 4.6, h: 2.2, seed: 310 + i })) })
  wall(make, plane('x', -113.4, -1), { from: -55.1, to: 0, bottom: 25, top: 28, kind: M.RIBBED, tint: 0x8e9290, seed: 77, wear: 30 })
  wall(make, plane('x', -86, -1), { from: -76.6, to: -55.1, bottom: 13.8, top: 23.2, kind: M.BRICK, tint: 0x8f6d42, seed: 78, wear: 80, openings: [{ ...steel, u: -74, y: 18.6, w: 4, h: 2.6, seed: 320 }, { ...steel, u: -66, y: 18.6, w: 4, h: 2.6, seed: 321 }] })
  wall(make, plane('z', -76.6, -1), { from: -86, to: -65.4, bottom: 13.8, top: 23.2, kind: M.BRICK, tint: 0x8f6d42, seed: 79, wear: 80, openings: [{ ...steel, u: -84.4, y: 18.4, w: 4.4, h: 3, seed: 322 }, { ...steel, u: -70.4, y: 18.4, w: 4.4, h: 3, seed: 323 }, { u: -78.4, y: 14.8, w: 4, h: 4.2, fill: M.RIBBED, fillTint: 0x83888a, frame: 0x3a3d3e, seed: 5 }] })
  coping(make, plane('z', -76.6, -1), -86, -65.4, 23.2)
  wallPack(make, light, -76.4, 19.6, -76.62, [0, 0, -1])
}
