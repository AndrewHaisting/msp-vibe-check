import { M, plane, slab, panel, wall, bollard, streetHeight } from './tyler-kit.js'

const left = -63.2, right = -47, crest = -55.3, eave = 25.4, ridge = 26.9
const rust = 0x5d3f32, silver = 0x9c9d98, iron = 0x5a4a43
const roofY = x => ridge - (ridge - eave) * Math.abs(x - crest) / (x < crest ? crest - left : right - crest)
const openBays = [[-79, -36, -59.4, -50], [-29, -6.2, -54.4, -49.4]]

export function shed({ make, light, letters }) {
  portal(make, light, letters)
  const step = 5.18
  for (let i = 0; i <= 20; i++) truss(make, Math.max(-103.4, -.4 - i * step))
  for (let i = 0; i < 6; i++) {
    const x = left + .8 + i * (right - left - 1.6) / 5
    make.box(M.STEEL, x - .05, x + .05, roofY(x) - .18, roofY(x) - .02, -103.6, -.2, rust, 5, 70)
  }
  const sheet = (x0, x1, z0, z1, seed) => {
    const p = (x, z, d) => [x, roofY(x) + d, z]
    make.face(M.RIBBED, [p(x0, z1, .03), p(x1, z1, .03), p(x1, z0, .03), p(x0, z0, .03)], silver, seed, 38, 0)
    make.face(M.RIBBED, [p(x0, z0, 0), p(x1, z0, 0), p(x1, z1, 0), p(x0, z1, 0)], 0x8b847a, seed, 60, 0)
  }
  const strip = (z0, z1, x0, x1, seed) => {
    if (x0 < crest && x1 > crest) {
      sheet(x0, crest, z0, z1, seed)
      sheet(crest, x1, z0, z1, seed + 1)
    } else sheet(x0, x1, z0, z1, seed)
  }
  let from = -103.8
  for (const [z0, z1, x0, x1] of openBays) {
    strip(from, z0, left - .3, right + .3, 11)
    strip(z0, z1, left - .3, x0, 14)
    strip(z0, z1, x1, right + .3, 16)
    for (let z = z0 + 1.3; z < z1; z += 1.72) for (const [a, b] of [[x0, Math.min(x1, crest)], [Math.max(x0, crest), x1]]) if (b > a) {
      make.beam(M.STEEL, [a, roofY(a) - .05, z], [b, roofY(b) - .05, z], .06, .1, rust, 5, undefined, 60)
    }
    from = z1
  }
  strip(from, .4, left - .3, right + .3, 12)
  crane(make, light, letters)
  sides(make, light)
  floor(make)
}

function truss(make, z) {
  const ground = streetHeight(-55, z), low = 23.1
  for (const x of [left + .28, right - .28]) {
    make.box(M.STEEL, x - .15, x + .15, ground - .2, roofY(x) - .15, z - .014, z + .014, rust, 7, 60)
    for (const s of [-1, 1]) make.box(M.STEEL, x + s * .15 - .012, x + s * .15 + .012, ground - .2, roofY(x) - .15, z - .13, z + .13, rust, 8, 60)
    make.box(M.CONCRETE, x - .3, x + .3, ground - .3, ground + .32, z - .3, z + .3, 0x99907f, 4, 65)
    make.box(M.STEEL, x - .24, x + .24, ground + .32, ground + .35, z - .22, z + .22, rust, 5, 60)
    for (const [a, b] of [[-.18, -.16], [.18, .16], [-.18, .16], [.18, -.16]]) make.drum(M.STEEL, x + a, ground + .35, ground + .39, z + b, .022, 0x463630, 6, 3, 60)
  }
  const member = (a, b, w = .11) => make.beam(M.STEEL, [a[0], a[1], z], [b[0], b[1], z], w, .1, rust, 9, [0, 0, 1], 55)
  member([left + .3, low], [right - .3, low], .15)
  member([left + .3, roofY(left) - .28], [crest, ridge - .28], .15)
  member([crest, ridge - .28], [right - .3, roofY(right) - .28], .15)
  const nodes = [left + .6, left + 2.9, left + 5.4, crest, crest + 2.7, crest + 5.2, right - .6]
  for (let i = 0; i < nodes.length; i++) {
    const x = nodes[i], up = roofY(x) - .28
    member([x, low], [x, up], .07)
    if (i < nodes.length - 1) member(i % 2 ? [x, up] : [x, low], i % 2 ? [nodes[i + 1], low] : [nodes[i + 1], roofY(nodes[i + 1]) - .28], .07)
    make.box(M.STEEL, x - .17, x + .17, low - .06, low + .2, z - .06, z + .06, rust, 6, 60)
  }
  for (const [x, s] of [[left + .3, 1], [right - .3, -1]]) member([x, low - 1.5], [x + s * 1.5, low], .1)
}

function crane(make, light, letters) {
  const yellow = 0xe3ab14, y = 21.35
  for (const x of [left + .75, right - .75]) {
    make.box(M.STEEL, x - .13, x + .13, y - .04, y, -103.4, -.6, iron, 4, 50)
    make.box(M.STEEL, x - .012, x + .012, y, y + .42, -103.4, -.6, iron, 5, 50)
    make.box(M.STEEL, x - .13, x + .13, y + .42, y + .46, -103.4, -.6, iron, 6, 50)
    make.box(M.STEEL, x - .03, x + .03, y + .46, y + .53, -103.4, -.6, 0x77716a, 6, 25)
    for (let i = 0; i <= 20; i++) {
      const z = Math.max(-103.4, -.4 - i * 5.18), s = x < -55 ? -1 : 1
      make.box(M.STEEL, Math.min(x, x + s * .5), Math.max(x, x + s * .5), y - .2, y - .04, z - .12, z + .12, iron, 6, 55)
    }
  }
  const z = -81.4
  for (const side of [-.62, .62]) {
    const at = z + side
    make.box(M.STEEL, left + .9, right - .9, y + .62, y + .66, at - .15, at + .15, yellow, 5, 20)
    make.box(M.STEEL, left + .9, right - .9, y + .66, y + 1.32, at - .015, at + .015, yellow, 6, 24)
    make.box(M.STEEL, left + .9, right - .9, y + 1.32, y + 1.36, at - .15, at + .15, yellow, 7, 24)
    for (let x = left + 2.4; x < right - 1; x += 1.7) make.box(M.STEEL, x - .01, x + .01, y + .66, y + 1.32, at - .13, at + .13, yellow, 8, 24)
  }
  for (const x of [left + .75, right - .75]) {
    make.box(M.STEEL, x - .17, x + .17, y + .6, y + .98, z - 1.75, z + 1.75, yellow, 4, 26)
    for (const s of [-1.45, 1.45]) make.beam(M.STEEL, [x - .06, y + .7, z + s], [x + .06, y + .7, z + s], .34, .34, 0x43403c, 3, undefined, 50)
  }
  const trolley = -52.8
  make.box(M.STEEL, trolley - .6, trolley + .6, y + 1.38, y + 1.52, z - .75, z + .75, 0xc99412, 4, 30)
  make.tube(M.STEEL, [[trolley - .45, y + 1.78, z], [trolley + .45, y + 1.78, z]], .25, 0x554c43, 14, 3, 40)
  make.box(M.STEEL, trolley - .8, trolley - .5, y + 1.52, y + 2, z - .2, z + .2, 0x3f5c54, 4, 25)
  for (const s of [-.09, .09]) make.tube(M.STEEL, [[trolley + s, y + 1.6, z], [trolley + s * .6, y - 1.1, z]], .012, 0x3b3835, 5)
  make.box(M.STEEL, trolley - .16, trolley + .16, y - 1.62, y - 1.08, z - .1, z + .1, yellow, 5, 30)
  make.tube(M.STEEL, Array.from({ length: 9 }, (_, i) => {
    const a = 1.7 - i * .56
    return [trolley + Math.cos(a) * .17, y - 1.93 + Math.sin(a) * .17, z]
  }), t => .042 * (1 - t * .5), 0x38332f, 8, 4, 30)
  make.tube(M.STEEL, [[trolley, y - 1.6, z], [trolley, y - 1.78, z]], .03, 0x38332f, 8)
  letters.write('CROWN IRON WORKS CO.', [-56.6, y + .99, z + .64], [1, 0, 0], [0, 1, 0], 4.7, .37, 0x201d19, { depth: .006 })
  letters.write('5 TONS', [-50.2, y + .99, z + .64], [1, 0, 0], [0, 1, 0], 1.35, .34, 0x201d19, { depth: .006 })
  letters.write('CROWN IRON WORKS CO.', [-56.6, y + .99, z - .64], [-1, 0, 0], [0, 1, 0], 4.7, .37, 0x201d19, { depth: .006 })
}

function portal(make, light, letters) {
  const front = plane('z', 0, 1), g = streetHeight(-55, 1), sill = 19.9
  const brick = { bottom: g - .5, top: 23.2, kind: M.BRICK, wear: 60 }
  wall(make, front, { ...brick, from: left, to: left + .6, tint: 0xa5804f, seed: 141 })
  for (let u = left + .6, i = 0; u < right - .3; u += 1.86, i++) {
    slab(make, front, M.STEEL, u, Math.min(right, u + 1.84), sill, sill + 1.05, -.06, .04, 0x8b8677, 60 + i, 62)
    slab(make, front, M.STEEL, u - .05, u + .05, sill - .05, sill + 1.1, -.06, .1, rust, 6, 70)
  }
  for (const y of [sill - .04, sill + 1.05]) slab(make, front, M.STEEL, left + .5, right, y, y + .07, -.1, .16, rust, 6, 60)
  const brickClearance = .002
  slab(make, front, M.RIBBED, left + .6, right, sill - .85, sill - .02, -.05 - brickClearance, -brickClearance, 0x8d7462, 21, 62, 9)
  slab(make, front, M.STEEL, left + .6, right, sill - 1.02, sill - .84, -.12, .1, rust, 6, 65)
  const posts = [left + .85, left + 5.45, left + 10.1, right - .35]
  for (const [i, x] of posts.entries()) {
    const face = i === 3 ? -brickClearance : 0
    make.box(M.STEEL, x - .16, x + .16, g - .3, sill - .95, face - .32, face, rust, 7, 55)
    const pad = i === 3 ? .12 : .23
    make.box(M.STEEL, x - pad, x + pad, g - .1, g + 1.95, -.06, .34, 0xe8b70e, 5, 26)
  }
  meshScreen(make, posts[0] + .16, posts[2] - .16, g, sill - 1)
  for (const x of [left + 3.2, left + 5.5, crest, crest + 2.8, right - 3.1]) make.beam(M.STEEL, [x, sill + 1.1, -.25], [x, roofY(x) - .1, -.25], .13, .13, rust, 5, undefined, 58)
  for (const y of [22, 23.05, 24.1]) make.beam(M.STEEL, [left + .3, y, -.2], [right - .3, y, -.2], .09, .06, rust, 5, undefined, 58)
  for (const [a, b] of [[left - .3, crest], [crest, right + .3]]) {
    make.beam(M.STEEL, [a, roofY(a) - .08, .3], [b, roofY(b) - .08, .3], .1, .26, 0x6b4d3c, 4, undefined, 55)
    make.beam(M.RIBBED, [a, roofY(a) + .07, .2], [b, roofY(b) + .07, .2], .5, .04, 0x7b7c77, 4, undefined, 45)
  }
  crownSign(make, light, letters)
  const drive = Math.min(streetHeight(left, 3), streetHeight(-56, 3))
  steelPlanter(make, left - .9, left + .7, 1.4, 3.2, drive - .05, 1.4)
  steelPlanter(make, left + 1.1, left + 5.9, 1.9, 3.4, drive - .05, 1.5)
  make.box(M.STEEL, right + .1, right + .55, 23.7, 24.15, -.2, .25, 0x5a5d5e, 4, 20)
  make.box(M.GLOW, right + .14, right + .5, 23.74, 24.1, .25, .27, 0xfff0d2, 1, 60, 50)
}

function meshScreen(make, x0, x1, g, top) {
  const n = 7
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n
    make.box(M.STEEL, x - .035, x + .035, g, top, -.2, -.13, 0x393b3b, 4, 20)
  }
  for (const y of [g + .12, g + 2.2, top - .06]) make.box(M.STEEL, x0, x1, y - .025, y + .025, -.19, -.14, 0x393b3b, 4, 20)
  const screen = [[x0, g + .1, -.165], [x1, g + .1, -.165], [x1, top, -.165], [x0, top, -.165]]
  make.face(M.MESH, screen, 0x5a5d5b)
  make.face(M.MESH, screen.slice().reverse(), 0x5a5d5b)
}

function crownSign(make, light, letters) {
  const y = 23.55, z = .12, size = 1.12, grey = 0xb4bcc4, lime = 0xa9cf3f
  for (const [letter, x, w] of [['C', -58.6, .98], ['R', -57.15, .92], ['W', -52.15, 1.35], ['N', -50.4, .98]]) {
    letters.write(letter, [x, y, z], [1, 0, 0], [0, 1, 0], w, size, grey, { depth: .11, weight: 500, glow: 5 })
    letters.write(letter, [x, y, z - .01], [-1, 0, 0], [0, 1, 0], w, size, 0x3d4042, { depth: .01, weight: 500 })
    make.tube(M.PLAIN, [[x, y + size / 2, z], [x, roofY(x) - .2, z]], .008, 0x1a1a1a, 4)
  }
  const ox = -54.75
  const circle = r => Array.from({ length: 33 }, (_, i) => [ox + Math.cos(i * .19635) * r, y + Math.sin(i * .19635) * r, z + .05])
  make.tube(M.GLOW, circle(.5), .085, lime, 8, 3, 55, 5)
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, long = i % 2 === 0
    for (const [r, s] of long ? [[.78, .062], [.95, .05], [1.11, .085]] : [[.76, .05], [.9, .062]]) make.ball(M.GLOW, ox + Math.cos(a) * r, y + Math.sin(a) * r, z + .05, s, lime, 3, 55, 5)
    if (long) make.beam(M.PLAIN, [ox + Math.cos(a) * .55, y + Math.sin(a) * .55, z + .05], [ox + Math.cos(a) * 1.1, y + Math.sin(a) * 1.1, z + .05], .02, .02, 0x3d4042)
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    make.beam(M.PLAIN, [ox, y, z + .03], [ox + Math.cos(a) * (i % 2 ? .19 : .3), y + Math.sin(a) * (i % 2 ? .19 : .3), z + .03], .045, .03, grey, 3, [0, 0, 1])
  }
  light.lamp([-54.7, 21.7, 2.4], 0xfff0d8, 34, 9, [0, .75, -1], .1)
  make.box(M.PLAIN, -55.1, -54.3, 21.1, 21.25, .2, .5, 0x2a2c2d)
  make.box(M.GLOW, -55.05, -54.35, 21.25, 21.27, .24, .46, 0xfff0d8, 1, 40, 40)
}

function steelPlanter(make, x0, x1, z0, z1, base, height) {
  const t = .012, top = base + height
  for (const [a, b, c, d] of [[x0, x1, z0, z0 + t], [x0, x1, z1 - t, z1], [x0, x0 + t, z0, z1], [x1 - t, x1, z0, z1]]) make.box(M.CORTEN, a, b, base, top, c, d, 0x8a4a28, x0 * 9 & 255)
  for (const [a, b, c, d] of [[x0, x1, z0, z0 + .06], [x0, x1, z1 - .06, z1], [x0, x0 + .06, z0, z1], [x1 - .06, x1, z0, z1]]) make.box(M.CORTEN, a, b, top - .015, top, c, d, 0x7a4326, 7)
  make.box(M.SOIL, x0 + t, x1 - t, top - .24, top - .12, z0 + t, z1 - t, 0x4a3a2b, 5)
}

export function planter(make, x0, x1, z0, z1, height, soilTint = 0x4a3a2b) {
  const base = Math.min(streetHeight(x0, z0), streetHeight(x1, z1), streetHeight(x0, z1), streetHeight(x1, z0)) - .04
  const top = Math.max(streetHeight(x0, z0), streetHeight(x1, z1)) + height
  const t = .012
  make.box(M.CORTEN, x0, x1, base, top, z0, z0 + t, 0x8a4a28, x0 * 9 & 255)
  make.box(M.CORTEN, x0, x1, base, top, z1 - t, z1, 0x8a4a28, x1 * 9 & 255)
  make.box(M.CORTEN, x0, x0 + t, base, top, z0, z1, 0x8a4a28, 5)
  make.box(M.CORTEN, x1 - t, x1, base, top, z0, z1, 0x8a4a28, 6)
  for (const z of [z0, z1 - .05]) make.box(M.CORTEN, x0, x1, top - .012, top, z, z + .05, 0x7a4326, 7)
  for (const x of [x0, x1 - .05]) make.box(M.CORTEN, x, x + .05, top - .012, top, z0, z1, 0x7a4326, 8)
  make.box(M.SOIL, x0 + t, x1 - t, top - .2, top - .08, z0 + t, z1 - t, soilTint, 5)
  return top - .08
}

function sides(make, light) {
  const inner = plane('x', left + .02, 1)
  const steel = { columns: 4, rows: [.33, .66], frame: 0x25282a, room: 0, lit: 55, depth: .2, sill: M.STONE }
  const openings = []
  for (let i = 0; i < 11; i++) {
    openings.push({ ...steel, u: -73.6 + i * 6.6, y: 16.2, w: 3.3, h: 2.5, seed: 330 + i })
    openings.push({ ...steel, u: -73.6 + i * 6.6, y: 20.1, w: 3.3, h: 1.7, rows: [.5], seed: 350 + i })
  }
  openings[8] = { u: -47.2, y: 14.7, w: 1.6, h: 2.5, columns: 2, frame: 0x25282a, room: 0, lit: 100, seed: 12 }
  wall(make, inner, { from: -76.6, to: -.6, bottom: 13.5, top: 24.9, kind: M.BRICK, tint: 0x9d7a4b, seed: 142, wear: 80, openings })
  const outer = plane('x', right + .06, 1)
  slab(make, outer, M.RIBBED, -78, -34.5, 23.9, 25.5, -.03, 0, 0x8d8b84, 31, 45)
  slab(make, outer, M.RIBBED, -103.6, -78, 21.9, 25.5, -.03, 0, 0x8d8b84, 32, 45)
  for (let z = -36.2; z > -78; z -= 5.18) make.beam(M.STEEL, [right - .2, 23.6, z], [right - .2, 15.4, z - 5.1], .05, .02, rust, 4, undefined, 60)
  make.tube(M.STEEL, [[right + .2, 25.3, -34], [right + .2, 25.2, -103]], .08, 0x6b6963, 8, 3, 40)
  for (const z of [-46, -66.7, -87.4]) make.tube(M.STEEL, [[right + .2, 25.2, z], [right + .12, 24.8, z], [right + .12, streetHeight(right, z) + .1, z]], .055, 0x6b6963, 8, 3, 40)
  for (const z of [-7, -26, -36, -50, -62, -74]) {
    make.tube(M.PLAIN, [[-55, 23.1, z], [-55, 21.9, z]], .012, 0x1a1a1a, 5)
    make.tube(M.PLAIN, [[-55, 22.05, z], [-55, 21.72, z]], t => .05 + t * .27, 0x1b1d1e, 16)
    make.disk(M.GLOW, [-55, 21.74, z], .27, 0xffe0b0, 16, 1, -1, 50)
    if (z !== -36 && z !== -62) light.lamp([-55, 21.6, z], 0xffcb8c, 40, 15, [0, -1, 0], -.05)
  }
}

function floor(make) {
  for (const [x, z] of [[-61.2, -2.4], [-59, -3.1], [-56.8, -2.2], [-60.8, -7.6], [-50.4, -40.5], [-59.6, -48], [-59.8, -58], [-50.2, -55], [-59.6, -68]]) concretePot(make, x, z)
  sidePlanters(make)
  for (const [x, z] of [[-55.6, -13], [-55.6, -21], [-55.4, -30]]) bench(make, x, z)
}

function sidePlanters(make) {
  for (const [z0, z1] of [[-15.5, -10.5], [-23.5, -18.5], [-34, -26.5]]) {
    const y = streetHeight(-59.5, z0)
    make.box(M.CONCRETE, -61.4, -57.6, y - .1, y + .62, z0, z1, 0x9a9080, z0 & 255, 60, 90)
    make.box(M.SOIL, -61.2, -57.8, y + .55, y + .66, z0 + .2, z1 - .2, 0x43362a, 6)
  }
  for (let z = -3; z > -76; z -= 5.18) {
    const y = streetHeight(-48.3, z)
    make.box(M.STEEL, -48.05, -47.65, y, y + 1.5, z - .2, z + .2, 0xe8b70e, 5, 30)
  }
}

function concretePot(make, x, z) {
  const y = streetHeight(x, z)
  make.tube(M.CONCRETE, [[x, y, z], [x, y + .95, z]], t => .5 + t * .16, 0xa29a8b, 18, 5, 45)
  make.tube(M.CONCRETE, [[x, y + .95, z], [x, y + .98, z]], .67, 0xada595, 18, 5, 30)
  make.disk(M.SOIL, [x, y + .96, z], .6, 0x43362a, 16)
}

export function bench(make, x, z, length = 2.2) {
  const y = streetHeight(x, z)
  for (let i = 0; i < 4; i++) make.box(M.WOOD, x - length / 2, x + length / 2, y + .43, y + .48, z - .25 + i * .13, z - .14 + i * .13, 0xa7794a, i * 30)
  for (const s of [-1, 1]) {
    const u = x + s * (length / 2 - .25)
    make.box(M.STEEL, u - .03, u + .03, y, y + .43, z - .24, z - .18, 0x2a2c2d, 2, 20)
    make.box(M.STEEL, u - .03, u + .03, y, y + .43, z + .18, z + .24, 0x2a2c2d, 2, 20)
    make.box(M.STEEL, u - .03, u + .03, y + .38, y + .43, z - .24, z + .24, 0x2a2c2d, 2, 20)
  }
}
