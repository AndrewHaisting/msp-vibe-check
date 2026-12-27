import { M, plane, slab, wall, coping, wallPack, hvac, bollard, gooseneck, streetHeight } from './tyler-kit.js'
import { bench } from './shed.js'
import { tree, shrub, random } from './plants.js'
import { layer } from './pavement.js'

const coal = 0x17191b, street = plane('z', 0, 1)

export function frost({ make, light, letters }) {
  const steel = { columns: 4, rows: [.5], frame: 0x1f2325, room: 0, lit: 50, depth: .2, sill: M.STONE }
  wall(make, street, {
    from: 21.8, to: 37.9, bottom: 13, top: 19.7, kind: M.BRICK, tint: 0x77463a, seed: 131, wear: 55,
    openings: [{ ...steel, u: 23.2, y: 15.4, w: 4.1, h: 2.5, seed: 540 }, { u: 28.7, y: 14.3, w: 2.2, h: 3.3, columns: 2, rows: [.72], frame: coal, room: 0, lit: 100, seed: 541, depth: .5 }, { ...steel, u: 32.4, y: 15.4, w: 4.1, h: 2.5, seed: 542 }],
  })
  slab(make, street, M.STONE, 21.8, 37.9, 18.4, 18.62, 0, .06, 0xb8ad98, 5, 50)
  coping(make, street, 21.8, 37.9, 19.7, 0x3c3f41)
  letters.write('1209', [26, 19, .02], [1, 0, 0], [0, 1, 0], 1.1, .44, 0xeae5da, { depth: .03 })
  letters.write('THE FROST BUILDING', [32.6, 19, .02], [1, 0, 0], [0, 1, 0], 6.4, .42, 0xeae5da, { depth: .03 })
  wall(make, plane('x', 37.9, 1), { from: -17.3, to: 0, bottom: 13, top: 19.7, kind: M.BRICK, tint: 0x77463a, seed: 132, wear: 60, openings: [{ ...steel, u: -14.8, y: 15.4, w: 4.6, h: 2.5, seed: 543 }, { ...steel, u: -7.6, y: 15.4, w: 4.6, h: 2.5, seed: 544 }] })
  coping(make, plane('x', 37.9, 1), -17.3, 0, 19.7, 0x3c3f41)
  const south = plane('z', -17.3, 1)
  const wide = { ...steel, w: 4.6, h: 2.7, columns: 5 }
  const row = []
  for (let i = 0; i < 7; i++) {
    const u = 39.4 + i * 6.35
    row.push({ ...wide, u, y: 18, h: 2.1, seed: 550 + i })
    if (i === 2) row.push({ u: u + .6, y: 14.2, w: 3.4, h: 3.1, columns: 3, rows: [.74], frame: coal, room: 2, lit: 100, seed: 560, depth: .4 })
    else row.push({ ...wide, u, y: 14.95, h: 2.4, room: i > 2 && i < 5 ? 2 : 0, lit: i > 2 && i < 5 ? 100 : 40, seed: 561 + i })
  }
  wall(make, south, { from: 37.9, to: 83.6, bottom: 13, top: 21.2, kind: M.BRICK, tint: 0x8a5844, seed: 133, wear: 50, openings: row })
  coping(make, south, 37.9, 83.6, 21.2, 0x3c3f41)
  slab(make, south, M.PLAIN, 52.2, 56.6, 17.42, 17.6, 0, 1.4, coal)
  letters.write('DOGWOOD COFFEE', [67.6, 17.68, -17.3], [1, 0, 0], [0, 1, 0], 5.4, .4, 0xf4efe3, { depth: .05, glow: 35 })
  wall(make, plane('x', 83.6, 1), {
    from: -54.9, to: -17.3, bottom: 13, top: 21.2, kind: M.BRICK, tint: 0x8a5844, seed: 134, wear: 50,
    openings: Array.from({ length: 6 }, (_, i) => [{ ...wide, u: -53 + i * 6.1, w: 4.2, y: 14.95, h: 2.4, seed: 570 + i }, { ...wide, u: -53 + i * 6.1, w: 4.2, y: 18, h: 2.1, seed: 580 + i }]).flat(),
  })
  coping(make, plane('x', 83.6, 1), -54.9, -17.3, 21.2, 0x3c3f41)
  wall(make, plane('z', -54.9, -1), { from: 37.9, to: 83.6, bottom: 13, top: 21.2, kind: M.BRICK, tint: 0x8a5844, seed: 135, wear: 75, openings: Array.from({ length: 6 }, (_, i) => ({ ...wide, u: 40 + i * 7.2, y: 17.4, seed: 590 + i })) })
  wall(make, plane('z', -77, -1), { from: 22, to: 37.9, bottom: 13, top: 19.8, kind: M.BRICK, tint: 0x8a5844, seed: 136, wear: 80, openings: [{ u: 24, y: 14, w: 3.6, h: 3.8, fill: M.RIBBED, fillTint: 0x8d918c, frame: 0x44494b, seed: 4 }, { ...wide, u: 30.4, y: 15.6, seed: 600 }] })
  wall(make, plane('x', 37.9, 1), { from: -77, to: -54.9, bottom: 13, top: 19.8, kind: M.BRICK, tint: 0x8a5844, seed: 137, wear: 80, openings: [{ ...wide, u: -74, y: 15.6, seed: 601 }, { ...wide, u: -65, y: 15.6, seed: 602 }] })
  make.box(M.MEMBRANE, 22, 37.6, 19.2, 19.4, -76.7, -.3, 0x44474a, 5)
  make.box(M.MEMBRANE, 38, 83.3, 20.7, 20.9, -54.6, -17.6, 0x8d8370, 6)
  for (const [x, z] of [[41, -37], [49, -37], [58, -36], [75, -40], [47, -24], [64, -26]]) hvac(make, x, 20.9, z, 2, 1.4, 1.9)
  for (const [x, z] of [[27, -30], [29, -56]]) hvac(make, x, 19.4, z, 1.9, 1.3, 1.7)
  for (const u of [44.6, 60.1, 77.2]) wallPack(make, light, u, 17.6, -17.28, [0, 0, 1])
  gooseneck(make, light, 29.8, 18.2, .02, 1, true)
  for (const x of [58, 61.5, 65]) cafe(make, x, -14.6)
  for (const x of [51.4, 57.4]) bollard(make, x, -15.9)
}

function cafe(make, x, z) {
  const y = streetHeight(x, z)
  make.drum(M.STEEL, x, y + .7, y + .73, z, .38, 0x3b4144, 18, 3, 8)
  make.tube(M.STEEL, [[x, y, z], [x, y + .7, z]], .03, 0x2a2d2f, 8)
  make.drum(M.STEEL, x, y, y + .03, z, .24, 0x2a2d2f, 14)
  for (const s of [-1, 1]) {
    const u = x + s * .68
    make.box(M.WOOD, u - .2, u + .2, y + .44, y + .47, z - .2, z + .2, 0xa7794a, 4)
    make.box(M.WOOD, u + s * .2 - .015, u + s * .2 + .015, y + .62, y + .86, z - .2, z + .2, 0xa7794a, 4)
    for (const a of [-.17, .17]) for (const b of [-.17, .17]) make.tube(M.STEEL, [[u + a, y, z + b], [u + a, y + (Math.sign(a) === s ? .86 : .44), z + b]], .011, 0x232527, 5)
  }
}

export function westSheds({ make, light, letters }) {
  const red = 0x7c3429, grey = 0xa3a39c
  const east = plane('z', 23.5, -1), low = plane('z', 22.3, -1)
  const windowed = { columns: 5, rows: [.25, .5, .75], frame: 0x3c4142, room: 2, lit: 25, depth: .12 }
  const openings = Array.from({ length: 9 }, (_, i) => ({ ...windowed, u: -70.6 + i * 7.9, y: 14.5, w: 5, h: 2.1, seed: 610 + i }))
  openings[7] = { u: -15, y: 12.9, w: 4.2, h: 3.9, fill: M.RIBBED, fillTint: 0x8c8f88, fillWear: 45, frame: 0x4b4f4d, seed: 5 }
  wall(make, east, { from: -73, to: .5, bottom: 12, top: 17.5, kind: M.RIBBED, tint: red, seed: 151, wear: 48, openings })
  slab(make, east, M.CONCRETE, -73, .5, 12, 13.95, 0, .05, 0x8d8576, 5, 90)
  wall(make, plane('x', .5, 1), {
    from: 23.5, to: 57.3, bottom: 11.4, top: 17.5, kind: M.RIBBED, tint: red, seed: 152, wear: 45,
    openings: [{ u: 36, y: 11.4, w: 5.2, h: 4.9, fill: M.RIBBED, fillTint: 0x8c8f88, fillWear: 40, frame: 0x4b4f4d, seed: 5 }, { ...windowed, u: 26, y: 14.3, w: 5, h: 2, seed: 620 }, { ...windowed, u: 47, y: 14.3, w: 5, h: 2, seed: 621 }],
  })
  const gable = [[.52, 17.5, 57.3], [.52, 17.5, 23.5], [.52, 21, 40.4]]
  make.face(M.RIBBED, gable, red, 153, 45)
  letters.write('CROWN IRON WORKS', [.56, 18.4, 40.4], [0, 0, -1], [0, 1, 0], 11, .95, 0xcfc6b2, { wear: 60, depth: .01 })
  make.face(M.RIBBED, [[-73, 17.5, 23.2], [-73, 21, 40.4], [.8, 21, 40.4], [.8, 17.5, 23.2]], grey, 154, 35, 0)
  make.face(M.RIBBED, [[-73, 21, 40.4], [-73, 17.3, 57.6], [.8, 17.3, 57.6], [.8, 21, 40.4]], 0x85867f, 155, 45, 0)
  for (let i = 0; i < 7; i++) make.face(M.GLOW, [[-67 + i * 9.8, 18.72, 28.4], [-67 + i * 9.8, 19.14, 30.6], [-65 + i * 9.8, 19.14, 30.6], [-65 + i * 9.8, 18.72, 28.4]], 0xb9b7a8, 3, 45, 2)
  make.box(M.RIBBED, -73.02, -73, 12, 21, 23.6, 57, red, 6, 50)
  wall(make, plane('z', 57.3, 1), { from: -73, to: .5, bottom: 11, top: 17.4, kind: M.RIBBED, tint: red, seed: 156, wear: 60, openings: Array.from({ length: 8 }, (_, i) => ({ ...windowed, u: -70 + i * 9, y: 13.5, w: 5.4, h: 2, seed: 630 + i })) })
  const doors = Array.from({ length: 15 }, (_, i) => ({ u: -181 + i * 7.2, y: streetHeight(-179 + i * 7.2, 22) + .04, w: 3.2, h: 2.15, fill: i % 3 ? M.RIBBED : M.WOOD, fillTint: i % 3 ? 0x7d7f79 : 0x6b4433, fillWear: 60, frame: 0x57302a, seed: 5 + i }))
  wall(make, low, { from: -183, to: -73, bottom: 12, top: 17.4, kind: M.RIBBED, tint: red, seed: 157, wear: 58, openings: doors })
  for (let u = -183; u < -73; u += 10) slab(make, low, M.CONCRETE, u, u + 10, 12, streetHeight(u + 5, 22) + .02, 0, .05, 0x8d8576, 5, 90)
  make.face(M.MEMBRANE, [[-183.3, 17.3, 22], [-183.3, 19.2, 27], [-125.4, 19.2, 27], [-125.4, 17.3, 22]], 0x423d38, 6)
  make.face(M.RIBBED, [[-125.4, 17.3, 22], [-125.4, 19.2, 27], [-73, 19.2, 27], [-73, 17.3, 22]], 0x77797a, 7, 40, 0)
  make.face(M.MEMBRANE, [[-183.3, 19.2, 27], [-183.3, 17.4, 31.4], [-73, 17.4, 31.4], [-73, 19.2, 27]], 0x4a4540, 8)
  wall(make, plane('z', 31, 1), { from: -183, to: -73, bottom: 12, top: 17.4, kind: M.RIBBED, tint: red, seed: 158, wear: 65 })
  make.face(M.RIBBED, [[-183, 12, 22.3], [-183, 12, 31], [-183, 17.4, 31], [-183, 19.2, 27], [-183, 17.4, 22.3]], red, 9, 55)
  for (const x of [-60, -28]) wallPack(make, light, x, 16.9, 23.48, [0, 0, -1])
  make.box(M.PLAIN, -73, .8, 17.38, 17.5, 23.05, 23.2, 0x6b6963)
}

export function stacks({ make, light, letters }) {
  const x0 = 18, x1 = 97, z0 = 28.5, z1 = 61, base = 12.2, top = 33.2
  const pale = 0xb9b7af, dark = 0x3b3f43, wood = 0x9b6b41
  const storey = 3.12, first = 16.6
  const windows = (from, to, seed) => {
    const list = []
    for (let f = 0; f < 5; f++) for (let u = from + 1.1, i = 0; u + 2.2 < to; u += 3.95, i++) {
      const balcony = i % 4 === 2
      list.push({ u, y: first + f * storey + (balcony ? .25 : .85), w: balcony ? 2.7 : 1.9, h: balcony ? 2.35 : 1.75, columns: balcony ? 2 : 1, frame: 0x25282a, room: 3, lit: 42, seed: seed + f * 7 + i, depth: .12 })
    }
    return list
  }
  const balconies = (site, from, to) => {
    for (let f = 0; f < 5; f++) for (let u = from + 1.1, i = 0; u + 2.2 < to; u += 3.95, i++) if (i % 4 === 2) {
      const y = first + f * storey + .2
      slab(make, site, M.CONCRETE, u - .3, u + 3, y - .18, y, 0, 1.5, 0x8b8c88, 4, 15)
      slab(make, site, M.PLAIN, u - .3, u + 3, y + 1.02, y + 1.07, 1.44, 1.5, dark)
      for (let k = 0; k <= 11; k++) slab(make, site, M.PLAIN, u - .3 + k * .297, u - .285 + k * .297, y, y + 1.04, 1.46, 1.48, dark)
      for (const e of [u - .3, u + 2.96]) slab(make, site, M.PLAIN, e, e + .04, y + 1.02, y + 1.07, 0, 1.5, dark)
    }
  }
  for (const [axis, at, out, from, to] of [['z', z0, -1, x0, x1], ['x', x0, -1, z0, z1], ['x', x1, 1, z0, z1], ['z', z1, 1, x0, x1]]) {
    const site = plane(axis, at, out)
    const shop = []
    for (let u = from + 1; u + 4.4 < to; u += 5.6) shop.push({ u, y: base + 1.1, w: 4.3, h: 2.6, columns: 3, rows: [.75], frame: 0x1c1f21, room: 2, lit: 55, depth: .25, seed: u * 3 & 255 })
    wall(make, site, { from, to, bottom: base - 1, top: first, kind: M.BRICK, tint: 0x6b4a3f, seed: 161, wear: 10, openings: shop })
    slab(make, site, M.PLAIN, from, to, first, first + .22, 0, .12, dark)
    const cuts = [from]
    while (cuts.at(-1) + 23 < to) cuts.push(cuts.at(-1) + 15.8)
    cuts.push(to)
    for (let i = 0; i < cuts.length - 1; i++) {
      const kind = i % 3 === 1 ? M.WOOD : M.RIBBED, tint = i % 3 === 1 ? wood : i % 3 ? dark : pale
      wall(make, site, { from: cuts[i], to: cuts[i + 1], bottom: first + .22, top: top - (i % 2 ? .6 : 0), kind, tint, seed: 165 + i, wear: 4, openings: windows(cuts[i], cuts[i + 1], 640 + i * 11) })
      balconies(site, cuts[i], cuts[i + 1])
      slab(make, site, M.PLAIN, cuts[i], cuts[i + 1], top - (i % 2 ? .6 : 0), top - (i % 2 ? .45 : -.15), -.3, .08, dark)
    }
  }
  make.box(M.MEMBRANE, x0 + .3, x1 - .3, top - .9, top - .7, z0 + .3, z1 - .3, 0xd9d8d2, 5)
  for (const [x, z] of [[31, 34], [44, 34], [66, 40], [83, 35], [27, 52], [88, 52]]) hvac(make, x, top - .7, z, 2, 1.4, 1.8)
  letters.write('TYLER STREET STACKS', [40, 16.05, z0 - .02], [-1, 0, 0], [0, 1, 0], 9.6, .62, 0xf3f1ea, { depth: .05, glow: 32 })
  for (const x of [26, 46, 70]) light.lamp([x, 16, z0 - 1.2], 0xffd9a8, 24, 13, [0, -1, -.1], -.1)
}

export function stacksYard({ make }) {
  const pen = layer(make)
  pen.area(M.CONCRETE, 18, 98, 24.6, 28.5, 0xb3ac9e, .1, 7, 20, 180)
  pen.area(M.TURF, 22, 96, 23, 24.6, 0x5c6c34, .09, 7)
  const kerb = (x0, x1, z0, z1) => {
    for (let x = x0; x < x1; x += 2.5) {
      const end = Math.min(x1, x + 2.5), y = streetHeight((x + end) / 2, z0)
      make.box(M.CONCRETE, x, end - .01, y - .1, y + .15, z0, z1, 0xaaa395, x & 255, 35)
    }
  }
  kerb(22, 97, 22.75, 23)
  const roll = random(44)
  for (let i = 0; i < 9; i++) tree(make, 25 + i * 8.3, 23.9, 5.6 + roll() * 1.4, .55, 700 + i, { density: .7 })
  for (let i = 0; i < 26; i++) shrub(make, 24 + i * 2.8, streetHeight(24 + i * 2.8, 24) + .08, 24 + roll() * .3, .34, 800 + i, undefined, 9)
  pen.area(M.CONCRETE, .4, 1.9, 24, 66, 0xaaa295, .02, 5, 60, 150)
  pen.area(M.TURF, -5, .4, 18.9, 23.4, 0x737445, .012, 9)
  const y = streetHeight(-2.9, 21.7)
  make.box(M.STEEL, -3.9, -1.9, y, y + 1.35, 21, 22.4, 0x5d7061, 4, 14)
  make.box(M.CONCRETE, -4.2, -1.6, y - .1, y + .1, 20.7, 22.7, 0xa39b8b, 4, 40)
  bench(make, 34, 27.6)
  bench(make, 62, 27.6)
}
