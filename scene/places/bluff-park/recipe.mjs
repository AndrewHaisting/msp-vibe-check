import { definePlace } from '../define.mjs'
import * as M from '../../library/mason.js'

const white = 0xe5e3dc
const coal = 0x252429
const bands = [0x625c5b, 0x635e5c, 0x898483, 0x676160, 0x555252, 0x656260]

function plaza({ make }) {
  make.box(M.CONCRETE, -8.67, 9.05, .48, 1.06, -4.54, 5.26, 0xb0a497, 4, 28)
  make.box(M.CONCRETE, -8.67, .44, 1.06, 1.4, -4.54, 4.94, 0xaba299, 7, 24)
  for (let i = 0; i < 3; i++) {
    make.box(M.CONCRETE, -7.8, -.36, .72, 1.26 - i * .145, -4.9 - .35 * i, -4.545 - .35 * i, 0xb7ada1, 4 + i, 26)
    make.box(M.STEEL, -7.78, -.38, 1.235 - i * .145, 1.261 - i * .145, -4.92 - .35 * i, -4.87 - .35 * i, 0x706962)
  }
  const apron = [[-1, 5.25], [9, 5.25], [14.5, 11.4], [6.5, 18.2], [-1, 9]]
  make.face(M.CONCRETE, apron.map(([x, z]) => [x, 1.058, z]), 0xbaada1, 43, 35, 0, [0, 1, 0])
  for (let i = 0; i < apron.length; i++) {
    const [x, z] = apron[i], [u, v] = apron[(i + 1) % apron.length]
    make.beam(M.CONCRETE, [x, .82, z], [u, .82, v], .042, .472, 0x868078)
  }
  for (let i = 0; i < 6; i++) {
    const x = 9.46 + .58 * i, z = 8.32 + .69 * i
    const tube = [[x, 1.05, z], [x, 1.7, z]]
    for (let j = 0; j <= 8; j++) {
      const a = Math.PI * j / 8
      tube.push([x - .3 * (1 - Math.cos(a)), 1.7 + .34 * Math.sin(a), z + .25 * (1 - Math.cos(a))])
    }
    tube.push([x - .6, 1.05, z + .5])
    make.tube(M.GALVANIZED, tube, .026, 0x979697, 8, i, 24)
    for (const [u, , v] of [tube[0], tube.at(-1)]) make.drum(M.STEEL, u, 1.056, 1.076, v, .072, 0x524c49, 12)
  }
}

function approaches({ make }) {
  function ramp(a, b, dx, dz, width) {
    const side = ([x, y, z], d) => [x + d * dx, y, z + d * dz]
    const w = width / 2
    make.face(M.CONCRETE, [side(a, -w), side(b, -w), side(b, w), side(a, w)], 0xac9f90, 21, 35, 0, [0, 1, 0])
    for (const d of [-w, w]) {
      const skirt = p => side(p, d).map((v, i) => i === 1 ? v - .22 : v)
      make.beam(M.CONCRETE, skirt(a), skirt(b), .056, .439, 0x928c82, 2)
    }
  }
  ramp([5.27, 1.061, -4.505], [5.27, .617, -11.4], 1, 0, 6.8)
  ramp([9.03, 1.061, .84], [13.83, .69, .84], 0, 1, 7.8)
  ramp([10.57, 1.059, 14.68], [13.62, .759, 18.3], .763, -.646, 8.7)
  for (const x of [1.91, 8.61]) {
    const rail = (i, h) => [x, 1.06 - .095 * i + h, -4.51 - 1.47 * i]
    for (const h of [.33, .86]) make.tube(M.GALVANIZED, [rail(0, h), rail(4, h)], .023, 0xb3afaa)
    for (let i = 0; i <= 4; i++) {
      make.beam(M.PAINTED_STEEL, rail(i, -.08), rail(i, .92), .069, .069, 0x6d4639, 4)
      make.place('postCap', rail(i, .92), .018, i, 1, { yaw: 0 })
      const [u, y, v] = rail(i, -.01)
      make.drum(M.STEEL, u, y, y + .052, v, .083, 0x66534d, 10)
    }
  }
}

function shell({ make, light }) {
  make.box(M.BLOCK, -7.99, .51, 1.38, 4.54, 2.8, 4.86, 0x625e59, 18, 6)
  make.box(M.BLOCK, .5, 7.21, 1.05, 4.54, -3.47, 4.46, 0x625f5c, 33, 16)
  for (let i = 0; i < 16; i++) {
    const y = 1.39 + i * .194
    make.box(M.BLOCK, -7.994, .507, y, y + .189, 2.754, 2.804, bands[i % 6], i, 23)
  }
  for (let i = 0; i < 17; i++) {
    const y = 1.16 + i * .198
    make.box(M.BLOCK, .5, 7.21, y, y + .194, -3.495, -3.461, bands[i % 6], 2 + i, 29)
  }
  make.box(M.STEEL, 2.27, 4.52, 1.06, 3.64, -3.553, -3.47, coal)
  for (const x of [2.34, 3.4]) {
    make.box(M.ENAMEL, x, x + 1.048, 1.102, 3.56, -3.57, -3.55, 0x3b393b, 5)
    make.box(M.STEEL, x, x + 1.048, 1.12, 1.34, -3.58, -3.57, 0x575257)
  }
  make.tube(M.STEEL, [[3.28, 2.05, -3.54], [3.28, 2.05, -3.69], [3.04, 2.05, -3.69]], .019, 0xafa8a1)
  const high = z => 5.38 - z * .146
  const plane = (x, u, lift) => [[x,-4.12],[x,4.88],[u,4.88],[u,-4.12]].map(([a,z])=>[a,high(z)+lift,z])
  make.face(M.MEMBRANE, plane(-8.07, .61, .202), 0xa49f99)
  make.face(M.MEMBRANE, [[.61, 4.86, 4.52], [8, 4.86, 4.52], [8, 4.86, -4.04], [.61, 4.86, -4.04]], 0xb6b3ab, 34)
  for (let i = 0; i < 62; i++) {
    const x = -8.07 + i * .14
    make.face(M.WOOD, plane(x, x + .139, 0).reverse(), [0xbf946f, 0xac8560, 0xb28964, 0xb88f67][i % 4], i)
  }
  const edge = plane(-8.07, .61, .1)
  for (let i = 0; i < 4; i++) make.beam(M.STEEL, edge[i], edge[(i + 1) % 4], .093, .244, white, 12)
  make.box(M.STEEL, .51, 8, 4.54, 4.863, -4.048, 4.52, white, 2)
  for (const side of [-1, 1]) {
    const x = -3.73 + side * 3.62
    make.box(M.CONCRETE, x - .32, x + .32, 1.39, 1.73, -3.84, -3.05, 0xb2b0a7)
    const a = [x, 1.71, -3.42]
    for (const dir of [-1, 1]) {
      const z = -3.2 + dir * .75
      make.tube(M.STEEL, [a, [x + side * .18, high(z) + .04, z]], .083, white, 14)
    }
    for (const z of [-2, 1.9]) {
      make.drum(M.STEEL, x, high(z) - .033, high(z) + .014, z, .197, coal, 18)
      make.disk(M.GLOW, [x, high(z) - .04, z], .148, 0xffdfa5, 18, 2, -1, 85)
      light.lamp([x, high(z) - .103, z], 0xffd69e, 12, 9, [0, -1, 0], .05)
    }
  }
}

function wing({ make, letters, light }) {
  const point = (u, y, d) => [4.42 + .646 * u - .763 * d, y, 5.85 + .763 * u + .646 * d]
  const bar = (kind, u, v, d, y, depth, height, color, seed) =>
    make.beam(kind, point(u, y, d), point(v, y, d), depth, height, color, seed)
  bar(M.BLOCK, -.72, 7.8, 2.45, 2.72, 4.88, 3.35, 0x625d5c, 87)
  for (let i = 0; i < 17; i++) {
    const y = 1.14 + i * .195
    bar(M.BLOCK, -.72, 7.8, 2.45, y, 4.92, .189, bands[i % 6], i)
  }
  bar(M.STEEL, -.79, 7.86, 2.45, 4.413, 5.013, .096, 0x39363a, 21)
  bar(M.MEMBRANE, -.78, 7.85, 2.45, 4.47, 4.98, .024, 0x8f837a, 13)
  for (const d of [.82, 2.45, 4.08]) {
    const at = point(8.23, 4.378, d)
    make.tube(M.STEEL, [point(7.78, 4.36, d), at], .023, coal)
    make.drum(M.STEEL, at[0], 4.329, 4.403, at[2], .117, coal, 12)
    make.disk(M.GLOW, [at[0], 4.327, at[2]], .098, 0xffe4b1, 12, 1, -1, 85)
    light.lamp(point(8.25, 4.29, d), 0xffdfa9, 2.4, 5, [-.21, -.95, -.24], .5)
  }
  const along = [.763, 0, -.646], up = [0, 1, 0]
  const end = (d, y) => point(7.829, y, d)
  letters.write('Father Hennepin Bluff Park', end(2.45, 4.04), along, up, 4.39, .287, white, { depth: .036, weight: 500 })
  for (const d of [.94, 2.46, 3.98]) {
    make.beam(M.STEEL, end(d, 1.44), end(d, 3.56), 1.39, .083, coal, 0, [.646, 0, .763])
    make.beam(M.ENAMEL, point(7.884, 1.52, d), point(7.884, 3.49, d), 1.24, .032, 0x41616a, 0, [.646, 0, .763])
    letters.write(d < 2 ? 'PARK' : d < 3 ? 'IN THE' : 'MUSIC', point(7.92, 2.86, d), along, up, 1.12, .28, 0xffda81)
    for (let i = 0; i < 13; i++) {
      const t = d - .55 + i * .09
      make.beam(M.ENAMEL, point(7.92, 1.67, t), point(7.92, 2.14 + .28 * Math.sin(3 * t), t), .052, .014, 0xcc9a61, i, [.646, 0, .763])
    }
  }
  bar(M.STEEL, 1.9, 5.9, -.055, 2.315, .1, 2.5, 0x29292d, 16)
  for (let i = 0; i < 3; i++) {
    const u = 1.94 + i * 1.31
    bar(M.ENAMEL, u, u + 1.28, -.12, 2.29, .04, 2.4, 0x3c3c41, i)
    bar(M.GALVANIZED, u, u + 1.28, -.145, 1.22, .014, .23, 0x777371, i)
  }
  for (const u of [2.06, 3.37, 4.68]) {
    make.tube(M.GALVANIZED, [point(u, 2.06, -.198), point(u, 2.38, -.198)], .016, 0xb8af96)
  }
  for (const [z, text, color] of [[-3.35, 'ALL', 0xe8734f], [-.38, 'MEN', 0xeac154], [2.76, 'WOMEN', 0xb2cd75]]) {
    letters.write(text, [7.29, 2.49, z + .64], [0, 0, -1], [0, 1, 0], .89, .234, color)
    make.box(M.STEEL, 7.21, 7.25, 1.06, 3.39, z, z + 1.26, coal, 56)
    make.box(M.ENAMEL, 7.25, 7.27, 1.11, 3.31, z + .068, z + 1.19, 0x343134, 16)
    make.tube(M.STEEL, [[7.27,2.1,z+.18],[7.37,2.1,z+.18],[7.37,2.1,z+.39]], .018, 0xb1afa8)
    make.box(M.GLOW, 7.42, 7.76, 4.51, 4.54, z + .21, z + 1, 0xffe4b1, 4, 80, 90)
    light.lamp([7.61,4.42,z+.64], 0xffe2be, 7, 7, [0,-1,0], .09)
  }
  for (let i = 0; i < 37; i++) {
    const z = -3.45 + i * .21
    make.box(M.GLASS, 7.211, 7.241, 3.48, 4.29, z, z + .197, 0x788888, i, 2)
  }
}

export const site = definePlace({
  id: 'bluff-park', origin: [968, -614], heading: -.165, floor: 1,
  vergeCut: [-9, -11.5, 15, 21], coverage: [-8.6, -4.45, 10, 15.5], extent: [-20, -20, 60, 64],
}, { skin: [plaza, approaches, shell, wing] })
