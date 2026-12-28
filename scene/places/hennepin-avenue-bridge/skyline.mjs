import { CONCRETE, GLOW, STEEL } from '../../library/mason.js'
import { bend, directions, end, grade, inner, outer, rail, start, station } from '../../geography/hennepin.js'
import { height, slope, wrapRadius } from './suspension.mjs'
import { stations } from './streetlights.mjs'

const iron = 0x61929e, stone = 0xcdc3af, jacket = 0x659b9c

function towers({ box, beam }) {
  for (const z of [start, end]) {
    for (const side of [-1, 0, 1]) {
      const x = side * (outer + .42), w = side ? 1.52 : 2.16
      box(CONCRETE, x - 2.5, x + 2.5, 1.62, 8.95, z - 2.53, z + 2.53, stone)
      box(CONCRETE, x - w, x + w, 8.9, 40.1, z - 1.75, z + 1.75, stone)
      box(CONCRETE, x - w * .74, x + w * .74, 40.1, 41.98, z - .83, z + .83, stone)
      for (const k of side ? [0] : [-.66, .66]) {
        box(GLOW, x + k - .19, x + k + .19, 40.06, 42.03, z - .98, z + .98, 0x36efda, 0, 0, 45)
      }
    }
    for (const side of directions) {
      beam(CONCRETE, [side * 2, 36.83, z], [side * 20.17, 36.83, z], 1.84, 2.89, stone)
      beam(CONCRETE, [side * 2, 7.84, z], [side * 20.17, 7.84, z], 3.58, 1.8, stone)
    }
  }
}

function cables({ beam, box }) {
  for (const x of [-outer, -inner, inner, outer]) {
    const cable = (a, b) => beam(STEEL, a, b, 2 * wrapRadius, 2 * wrapRadius, jacket)
    cable([x, 53.01 - .68148 * 63.48, -63.48], [x, 53.01 + .68148 * start, start])
    cable([x, 152.86 - .67375 * end, end], [x, 152.86 - .67375 * 217.62, 217.62])
    for (let i = 0; i < 25; i++) {
      const a = station(i), b = station(i + 1)
      cable([x, height(a), a], [x, height(b), b])
      if (!i) continue
      const z = a - .342 * Math.sin(Math.atan(slope(a)))
      beam(STEEL, [x, grade(z) - .247, a], [x, height(z), a], .065, .29, 0x859291)
      if (Math.abs(x) > 20) {
        const u = x + Math.sign(x) * .445
        box(GLOW, u - .16, u + .16, height(z) + .2, height(z) + .54, z - .16, z + .16, 0xe7f7ff, 0, 0, 15)
      }
    }
  }
}

export function skyline({ make }) {
  towers(make)
  cables(make)
  for (const side of directions) {
    for (let i = -4; i < 37; i++) {
      const a = station(i), b = station(i + 1)
      function run(x, y, width, depth, tint) {
        const p = z => [bend(z) + side * x, grade(z) + y, z]
        make.beam(STEEL, p(a), p(b), width, depth, tint)
      }
      run(11.26, -.31, 18.29, .43, 0xb0ada2)
      run(rail, .35, .35, .68, stone)
      run(rail, 1.34, .104, .18, 0x427882)
      if (i < 0 || i >= 25) {
        for (const x of [2.54, 19.615]) run(x, -1.48, .26, 2.04, iron)
      } else {
        for (const x of [inner, outer]) run(x, -1.428, .913, 2.258, iron)
        const y = grade(a) - 1.822
        make.beam(STEEL, [side * inner, y, a], [side * outer, y, a], .08, 1.397, iron)
      }
    }
    for (const z of stations) {
      const x = side * 2.248, y = grade(z) + 10.03, u = x + side * 1.219
      make.beam(STEEL, [x, grade(z), z], [x, y, z], .118, .118, 0x463f38)
      make.box(GLOW, u - .26, u + .26, y - .12, y + .12, z - .2, z + .2, 0xffb664, 0, 0, 158)
    }
    for (const z of [end + 145 * .3048, 236.9])
      for (const dx of [3.31, 11.41, 19.51]) {
        const x = bend(z) + side * dx
        make.box(CONCRETE, x - 1.17, x + 1.17, 3.8, grade(z) - 2.4, z - 1.04, z + 1.04, stone)
      }
  }
}
