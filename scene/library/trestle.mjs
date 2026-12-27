import { STEEL, WOOD } from './mason.js'

const iron = 0x292e32

export function trestle(make) {
  const tones = [0xb77e42, 0xc18d54, 0xb88049, 0xc38a4a, 0xa66f40, 0xba874c]
  for (let i = 0; i < 6; i++) {
    const z = (i - 3) * .142
    make.box(WOOD, -1.2, 1.2, .714, .76, z, z + .137, tones[i], i, 31)
  }
  for (const sign of [-1, 1]) {
    const x = sign * .926
    for (const side of [-1, 1]) {
      make.box(STEEL, x - .026, x + .026, .021, .72, .33 * side - .027, .33 * side + .027, iron, 2, 30)
      make.detail(.048, () => {
        make.beam(STEEL, [x, .31, side * .33], [x * .6, .714, side * .33], .024, .042, iron)
      })
    }
    make.box(STEEL, x - .027, x + .027, .658, .714, -.387, .387, iron, 3, 23)
    make.box(STEEL, x - .027, x + .027, .004, .046, -.37, .37, iron, 3, 28)
    make.detail(.014, () => {
      for (let i = 0; i < 6; i++)
        make.drum(STEEL, x, .76, .762, (i - 2.5) * .142, .0058, 0xb0ada0, 8, i)
    })
  }
}

export function stool(make, height, color) {
  const span = .18, foot = height * .32
  make.box(STEEL, -span, span, height - .034, height, -span, span, color, 1, 6)
  for (const side of [-1, 1]) for (const dir of [-1, 1]) {
    const low = [side * .186, .016, dir * .186]
    const high = [side * .134, height - .026, dir * .134]
    make.beam(STEEL, low, high, .036, .046, color, 2, [0, 0, 1], 9)
    make.detail(.038, () => {
      make.box(STEEL, low[0] - .022, low[0] + .022, 0, .027, low[2] - .026, low[2] + .026, iron)
      const point = [side * .17, foot, dir * .17]
      const end = [point[2], foot, -point[0]]
      make.beam(STEEL, point, end, .026, .024, color, 6, undefined, 21)
    })
  }
}
