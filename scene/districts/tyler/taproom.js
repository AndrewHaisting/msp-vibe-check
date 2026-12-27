import { BRICK, CONCRETE, GLOW, PLAIN, RIBBED, STEEL, WOOD } from '../../library/mason.js'

const floor = 15.31
const oak = 0x93613d, coal = 0x2a2d2c, red = 0xa23422, crane = 0xe3a329
const roof = z => 23.44 + 2.55 * (z + 103.1) / 12.7

function shed(make) {
  make.box(CONCRETE, -46.78, 6.24, floor - .17, floor, -102.96, -88.24, 0x918775, 11, 28, 224)
  const edge = (x, dir) => {
    const profile = [[-103, 23.48], [-90.4, 25.99], [-88.3, 22.49], [-88.3, 21.96], [-103, 21.96]]
    make.face(BRICK, profile.map(([z, y]) => [x, y, z]), 0xc6ad85, 114, 58, 0, [dir, 0, 0])
  }
  edge(-46.55, 1)
  edge(6.05, -1)
  for (const z of [-102.7, -88.55]) {
    const dir = z < -95 ? 1 : -1
    for (let i = 0; i < 11; i++) {
      const x = -46.42 + i * 5.2
      make.box(STEEL, x - .11, x + .11, floor, 22.5, z - .115, z + .115, red, i, 40)
      make.beam(STEEL, [x, 20.72, z + dir * .15], [x, 19.8, z], .065, .074, red, 7)
    }
    make.box(STEEL, -46.54, 6.1, 21.62, 22.1, z - .12, z + .12, red, 8, 25)
    make.box(STEEL, -46.54, 6.1, 21.58, 21.64, z - .26, z + .26, red, 8, 30)
  }
  for (let i = 0; i <= 10; i++) {
    const x = -46.42 + i * 5.2
    make.beam(STEEL, [x, roof(-102.9) - .18, -102.9], [x, roof(-90.4) - .18, -90.4], .17, .32, 0x484440, i)
    make.beam(STEEL, [x, roof(-90.4) - .18, -90.4], [x, 22.34, -88.35], .17, .32, 0x484440, i)
  }
}

function services({ make, light }) {
  for (const x of [-27.41, -25.62]) {
    make.box(STEEL, x - .045, x + .045, 21.85, 22.51, -102.66, -88.58, crane, 6, 18)
    for (const y of [21.79, 22.44]) make.box(STEEL, x - .23, x + .23, y, y + .077, -102.66, -88.58, crane, 6, 30)
    for (let i = 0; i < 10; i++) {
      const z = -102.38 + 1.48 * i
      make.box(STEEL, x - .186, x + .186, 21.85, 22.47, z, z + .032, crane, i, 17)
      make.box(STEEL, x - .021, x + .021, 22.49, 23.49, z - .021, z + .021, crane, 7, 17)
    }
    for (const y of [22.98, 23.49])
      make.tube(STEEL, [[x, y, -102.38], [x, y, -89.06]], .024, crane, 8, 4, 26)
  }
  for (const z of [-102.46, -88.78]) {
    make.box(STEEL, -27.72, -25.34, 21.73, 22.12, z - .16, z + .16, crane, 4, 40)
    for (const x of [-27.3, -25.79])
      make.tube(STEEL, [[x, 21.7, z - .105], [x, 21.7, z + .105]], .145, coal, 14, 1, 60)
  }
  for (let i = 0; i < 4; i++) {
    const x = -25.45 + i * .147, z = -98.67 + i * .68
    make.tube(STEEL, [[x, 21.95, -102.79], [x, 21.95, z - .3], [x, 21.83, z - .08], [x, 21.62, z], [x, 18.16, z]], .048, 0xb8aa90, 10, 1, 14)
    make.drum(STEEL, x, 18.15, 18.23, z, .094, 0x776d5d, 10)
  }
  for (const z of [-101.3, -99.66, -97.75]) make.box(STEEL, -25.72, -24.87, 21.84, 21.91, z, z + .061, crane, 7, 20)
  for (const z of [-101.4, -98.5, -95.6, -92.7, -89.85]) {
    make.box(STEEL, -27.61, -25.43, 21.68, 21.8, z - .088, z + .088, crane, 7, 20)
    make.tube(STEEL, [[-28.7, 21.67, z], [-26.45, 21.67, z]], .031, 0xaca291)
    for (let i = 0; i < 3; i++) {
      const x = -28.55 + i * .46
      make.drum(STEEL, x, 21.48, 21.68, z, .076, 0x969896)
      make.disk(GLOW, [x, 21.475, z], .066, 0xffeed1, 12, 1, -1, 75)
    }
    light.lamp([-28.26, 21.4, z], 0xffebb8, 14, 7, [.7, -1, 0], -.2, 2)
    light.lamp([-29.1, 21.15, z], 0xffdd99, 10, 6, [.92, .4, 0], .1, 2.8)
  }
}

function pendant({ make, light }, x, z, y, i) {
  make.tube(STEEL, [[x, roof(z) - .1, z], [x, y + .34, z]], .012, coal, 6, 7)
  make.drum(STEEL, x, y + .154, y + .405, z, .083, coal, 12)
  make.tube(STEEL, [[x, y, z], [x, y + .16, z]], t => .33 - .219 * t, 0x5e625c, 16, i, 24)
  make.tube(STEEL, [[x, y - .016, z], [x, y + .02, z]], .335, 0xb1ae9a, 16, i)
  make.face(GLOW, Array.from({ length: 16 }, (_, n) => {
    const a = n * Math.PI / 8
    return [x + .311 * Math.cos(a), y - .014, z + .311 * Math.sin(a)]
  }), 0xffecc5, i, 230, 68, [0, -1, 0])
  light.lamp([x, y - .09, z], 0xffdcaa, 13, 10, [0, -1, 0], -.48, 2.4)
}

function tank(make, x, z) {
  const silver = 0xc9c7b9
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    make.drum(STEEL, x + i * .726, floor, 16.83, z + j * .726, .074, 0x8b8a83, 10)
    make.drum(STEEL, x + i * .726, floor, floor + .052, z + j * .726, .13, 0x777572, 10)
  }
  make.tube(STEEL, [[x, 15.71, z], [x, 16.85, z]], t => .18 + t * 1.07, silver, 24)
  make.tube(STEEL, [[x, 16.85, z], [x, 20.45, z]], 1.25, silver, 24, 1, 4)
  make.tube(STEEL, [[x, 20.45, z], [x, 20.88, z]], t => 1.25 - t, silver, 24)
  make.drum(STEEL, x, 20.88, 21.17, z, .258, silver, 14)
  for (const y of [16.85, 18.65, 20.45])
    make.tube(STEEL, [[x, y - .022, z], [x, y + .022, z]], 1.269, 0x787879, 24)
  make.tube(STEEL, [[x, 15.72, z], [x, 15.55, z], [x, 15.5, z + 1.12], [x, 15.59, z + 1.49]], .052, silver)
  make.tube(STEEL, [[x, 20.88, z], [x, 21.51, z], [x, 21.72, z - .2], [x, 21.72, z - 1.77]], .07, silver)
  make.box(PLAIN, x - .12, x + .12, 15.63, 15.68, z + 1.28, z + 1.32, 0xc13324)
}

function bar({ make, letters }) {
  const slats = [0x663416, 0x985332, 0x9c6a3c, 0x65381e, 0x995735, 0x854127, 0x4e3120, 0xa7704b]
  make.box(WOOD, -25.86, -24.66, floor, 18.16, -101.55, -93.65, oak, 42, 33)
  make.box(WOOD, -28, -27.1, floor, 16.35, -101.3, -92.47, oak, 12, 54)
  for (let i = 0; i < 9; i++) {
    const y = floor + i * .116
    let z = -101.3
    for (let j = 0; z < -92.47; j++) {
      const end = Math.min(-92.47, z + .68 + ((j * 5 + i * 3) % 7) * .23)
      make.box(WOOD, -28.035, -27.995, y, y + .113, z, end, slats[(i + j * 7) % 8], j * 9 + i, 30)
      z = end
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = -28.28 + .33 * i
    make.box(WOOD, x, x + .328, 16.35, 16.45, -101.45, -92.33, slats[i + 1], 44 + i, 23)
  }
  make.box(WOOD, -27.93, -22.96, floor, 16.35, -92.44, -91.65, 0x8b5030, 13, 44)
  make.box(WOOD, -28.28, -22.86, 16.35, 16.45, -92.328, -91.46, 0x97552b, 17, 54)
  for (let i = 0; i < 9; i++) make.place('barstool', [-28.64, floor, -100.7 + .91 * i], .76, 81 + i, 1, { yaw: Math.sin(i * 1.7) * .14 })
  for (const z of [-99.45, -95.8]) {
    make.tube(STEEL, [[-25.99, 19.84, z], [-25.99, 21.8, z]], .022, coal, 8)
    make.box(STEEL, -26.05, -25.68, 21.761, 21.808, z - .05, z + .05, coal)
  }
  make.box(STEEL, -26.11, -25.88, 18.37, 19.88, -99.64, -95.58, coal, 23)
  const colors = [0x13a780, 0xc0226e, 0x218fc0, 0xde4524, 0xe3a92d]
  const menu = ['LAGER', 'WHEAT', 'PALE ALE', 'HELLES', 'PILS']
  for (let i = 0; i < 5; i++) {
    const y = 18.46 + i * .27
    make.box(PLAIN, -26.13, -26.111, y, y + .18, -99.37, -98.6, colors[i])
    letters.write(menu[i], [-26.117, y + .09, -97.58], [0, 0, 1], [0, 1, 0], 1.03, .183, 0xe2d6b8, { weight: 600 })
  }
  make.box(STEEL, -26.26, -25.84, 16.54, 16.61, -99.35, -95.59, 0x818283, 8)
  for (let i = 0; i < 14; i++) {
    const z = -99.1 + i * .244
    make.tube(STEEL, [[-25.86, 16.98, z], [-26.12, 16.98, z], [-26.14, 16.83, z]], .026, 0xd7a657)
    make.drum(STEEL, -26.08, 16.99, 17.06, z, .025, 0xd3a35d, 10)
    make.drum(WOOD, -26.08, 17.06, 17.31, z, .042, colors[i % 5], 10)
    make.drum(STEEL, -26.08, 17.3, 17.318, z, .044, 0xd3a35d, 10)
  }
  make.box(PLAIN, -23.95, -20.41, floor, 17.6, -92.55, -89.45, coal)
  make.box(RIBBED, -23.86, -20.5, 17.6, 20, -92.5, -89.5, 0x76892c, 4, 5, 18)
}

export function taproom(tools) {
  const { make } = tools
  shed(make)
  services(tools)
  bar(tools)
  for (let i = 0; i < 4; i++) for (let row = 0; row < 3; row++) {
    const x = -43.05 + i * 3.6, z = -99.11 + row * 3.55
    make.place('trestle', [x, floor, z], .76, i * 4 + row, 1, { yaw: 0 })
    for (let j = 0; j < 4; j++) for (const sign of [-1, 1]) {
      const index = i * 12 + row * 4 + j, shift = .075 * Math.sin(index * 1.7 + sign)
      make.place('seat', [x - .9 + .6 * j + shift, floor, z + sign * (.7 + shift)], .46, index, 1,
        { yaw: Math.sin(index * 7.473) * .188 })
    }
    pendant(tools, x, z, 19.93, i * 4 + row)
  }
  for (let i = 0; i < 6; i++) {
    const x = -19 + i * 4.1
    tank(make, x, -100.72)
    pendant(tools, x, -94.2, 21.65, 21 + i)
  }
}

