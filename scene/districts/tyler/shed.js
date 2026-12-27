import { M, plane, slab, panel, wall, bollard, streetHeight } from './tyler-kit.js'

const left = -63.2, right = -47, crest = -58, eave = 25.4, ridge = 26.9
const rust = 0x5d3f32, silver = 0x9c9d98, iron = 0x5a4a43
const roofY = x => x < crest ? eave - .5 + (ridge - eave + .5) * (x - left) / (crest - left) : ridge - (ridge - eave) * (x - crest) / (right - crest)
const openBays = [[-21, -10], [-73, -38]]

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
  sheet(left - .3, crest, -103.8, 0, 11)
  sheet(crest, -56, -103.8, 0, 12)
  sheet(-50, right + .3, -103.8, 0, 13)
  let from = -103.8
  for (const [a, b] of [...openBays].reverse()) {
    sheet(-56, -50, from, a, 14)
    from = b
  }
  sheet(-56, -50, from, 0, 15)
  for (const [a, b] of openBays) for (const x of [-56, -50]) make.box(M.RIBBED, x - .03, x + .03, roofY(x) - .2, roofY(x) + .16, a, b, silver, 5, 40)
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
  const nodes = [left + 1.4, left + 3.3, crest, crest + 2.7, crest + 5.4, crest + 8.1, right - .5]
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
  const front = plane('z', 0, 1), g = streetHeight(-55, 1)
  wall(make, front, {
    from: left, to: right, bottom: g - .4, top: 20.6, kind: M.BRICK, tint: 0xa5804f, seed: 141, wear: 60,
    openings: [{ u: left + 1.9, y: g - .4, w: right - left - 3.8, h: 20.1 - g - .1, open: true, depth: .6 }],
  })
  slab(make, front, M.STEEL, left, right, 19.75, 20.35, -.2, .09, rust, 6, 55)
  for (const y of [19.75, 20.31]) slab(make, front, M.STEEL, left, right, y, y + .04, 0, .2, rust, 6, 55)
  for (let x = left + .5; x < right; x += .62) make.beam(M.STEEL, [x, 20.05, .08], [x, 20.05, .112], .04, .04, 0x4a332a, 2, undefined, 60)
  const gable = x => roofY(x) - .02
  const cladding = [[left, 20.6, .02], [right, 20.6, .02], [right, gable(right), .02], [crest, ridge, .02], [left, gable(left), .02]]
  make.face(M.RIBBED, cladding, 0x86857e, 21, 42, 0)
  for (const [a, b] of [[left - .3, crest], [crest, right + .3]]) make.beam(M.RIBBED, [a, gable(a) + .06, .06], [b, gable(b) + .06, .06], .22, .18, 0x55534e, 4, undefined, 40)
  const cy = 22.65, h = 1.9
  const word = [['C', -61.1], ['R', -58.5], ['O', -55.5], ['W', -52.2], ['N', -49.1]]
  for (const [letter, x] of word) {
    if (letter !== 'O') letters.write(letter, [x, cy, .1], [1, 0, 0], [0, 1, 0], letter === 'W' ? 2.35 : 1.5, h, 0xbfc1bd, { depth: .13, weight: 800 })
  }
  const lime = 0x9bc53a, ox = -55.5
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, r0 = .86, r1 = i % 2 ? 1.16 : 1.38
    make.beam(M.PLAIN, [ox + Math.cos(a) * r0, cy + Math.sin(a) * r0, .2], [ox + Math.cos(a) * r1, cy + Math.sin(a) * r1, .2], .15, .12, lime, 3, [0, 0, 1])
  }
  const ring = Array.from({ length: 37 }, (_, i) => [ox + Math.cos(i * .17453) * .78, cy + Math.sin(i * .17453) * .78, .2])
  make.tube(M.PLAIN, ring, .1, lime, 8)
  light.lamp([ox, 23.1, 3.4], 0xfff0d8, 52, 12, [0, -.1, -1], .25)
  for (const x of [-60.4, -50.6]) {
    make.tube(M.PLAIN, [[x, 24.6, .1], [x, 24.75, 1.1], [x, 24.55, 1.3]], .025, 0x1b1c1d, 6)
    make.box(M.GLOW, x - .28, x + .28, 24.44, 24.5, 1.15, 1.4, 0xfff1da, 1, 60, 48)
  }
  for (const x of [left + 1.1, left + 2.9, -57.6, -55, -52.4, right - 2.9, right - 1.1]) bollard(make, x, 1.6)
  for (const [a, b] of [[-62.4, -59], [-51.2, -47.8]]) planter(make, a, b, 2.4, 3.3, .72)
  letters.write('THE SHED', [-60.9, 18.1, .012], [1, 0, 0], [0, 1, 0], 1.1, .24, 0xe7e2d5, { depth: .02 })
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
  for (const [x, z] of [[-60.4, -8], [-51, -9.5], [-60.2, -17], [-50.6, -24], [-60, -31], [-50.4, -40.5], [-59.6, -48], [-59.8, -58], [-50.2, -55], [-59.6, -68]]) concretePot(make, x, z)
  for (const [x, z] of [[-58.6, -12.6], [-52.6, -17.2], [-58, -27], [-53, -33]]) bench(make, x, z)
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
