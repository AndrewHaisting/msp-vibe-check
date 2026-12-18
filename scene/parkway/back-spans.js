import * as T from 'three'
import { batch, V } from '../model.js'
import { cast } from '../deck.js'
import { arch } from '../supports.js'
import { bend, directions, drift, end, grade, outer, station } from '../alignment.js'

// Section along the cable. The paired inner sockets share a single
// concrete housing. The exposed ends of the outer pair are recessed.
function cover(width, inset) {
  const shape = new T.Shape()
  const outline = [[216.9, 3.34], [216.9, 5.02], [218.26, 7.04],
    [219.12, 7.04], [223.27, 4.9], [223.41, 4.43], [223.41, 3.34]]
  for (const [i, [z, y]] of outline.entries()) {
    const a = z - 220
    shape[i ? 'lineTo' : 'moveTo'](inset ? a * .86 : a, inset ? 3.34 + (y - 3.34) * .865 : y)
  }
  shape.closePath()
  return new T.ExtrudeGeometry(shape, {
    depth: width, bevelSize: .042, bevelThickness: .047, bevelSegments: 1,
  }).translate(0, 0, -width / 2).rotateY(-Math.PI / 2)
}

export function backSpans(parent, m, stone) {
  const { place, box, finish } = batch(parent)
  const unit = V(1, 1, 1)
  const column = cast([
    [-4.91, 2.47, 2.22, .29],
    [-3.61, 2.36, 2.16, .264],
    [-.26, 2.21, 2.04, .25],
    [-.165, 2.13, 1.97, .232],
  ])
  const opening = arch(8.17, -1.432, .638, -.172, 1.73)
  for (const z of [end + 145 * .3048, 236.9]) {
    const y = grade(z) - 2.512
    for (const side of directions) {
      for (const dx of [3.31, 11.41, 19.51]) {
        place(column, stone, V(bend(z) + side * dx, y, z), unit)
      }
      for (const dx of [7.36, 15.46]) {
        place(opening, stone, V(bend(z) + side * dx, y, z), unit, undefined, 0xdad3c4)
      }
      for (let i = 0; i < 6; ++i) {
        const x = bend(z) + side * (2.54 + 3.415 * i)
        box(m.dark, x, y - .106, z, .69, .173, .95)
        box(m.girder, x, y - .013, z, .89, .065, 1.13)
      }
    }
  }

  const casing = cover(2.86, false)
  const panel = cover(.058, true)
  for (const side of directions) {
    const x = side * outer
    place(casing, stone, V(x, 0, 220), unit, undefined, 0xd3c9b9)
    for (const edge of directions) {
      place(panel, stone, V(x + edge * 1.469, 0, 220), unit, undefined, 0xb5ac9d)
    }
    box(stone, x, 3.825, 220.04, 3.08, 1.28, 6.84, 0x8c8171)
  }
  place(cover(4.91, false), stone, V(0, 0, 220), unit, undefined, 0xd3c9b9)
  box(stone, 0, 3.825, 220.04, 5.18, 1.28, 6.84, 0x8c8171)

  // Seat the deck on the bluff. The cap stops under the last girder,
  // with a higher return against the exposed face of the concrete slab.
  const x = bend(253)
  const slope = drift(253)
  const block = new T.BoxGeometry()
  const wall = (dx, y, z, w, h, d, tint) =>
    place(block, stone, V(x + dx + (z - 253) * slope, y, z), V(w, h, d), undefined, tint, slope)
  wall(0, 5.397, 254.7, 41.32, 4.67, 14.3, 0xa59d8a)
  wall(0, 7.673, 247.44, 41.69, .425, .67, 0xafa99d)
  wall(0, 8.763, 255.12, 41.16, 2.265, 12.21, 0xb5b1a5)
  const start = station(37), length = 62
  const street = (dx, y, w, h, tint) => place(block, stone,
    V(bend(start) + dx + drift(start) * length / 2, y, start + length / 2),
    V(w, h, length), undefined, tint, drift(start))
  street(0, 6.54, 41.38, 6.78, 0xa29785)
  street(0, 10.01, 41.38, .22, 0xbfbdb3)
  for (const side of directions) {
    street(side * 18.18, 10.21, 4.62, .24, 0xe6dbcd)
    street(side * 20.1, 10.4, .42, 1.1, 0xbaab8f)
    street(side * 2.33, 10.43, .54, .64, 0xc7ba9f)
    street(side * 14.61, 10.125, .11, .012, 0xffffff)
  }
  finish(() => false)
}
