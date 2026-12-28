import { definePlace } from '../define.mjs'
import { highRise } from '../../library/high-rise.mjs'

function pinnacle(context) {
  const { block, box, cladding, crown, balconies } = highRise(context)
  const pin = [
    [5, -426],
    [12, -416],
    [39.5, -436],
    [39, -450],
    [30, -452],
    [6, -441],
  ]
  block(pin, 18.9, 86.8, 23, 0xc38e71, 2)
  balconies(pin[1], pin[2], 18.9, 86.8, 23, [
    [0, 0.215],
    [0.48, 0.617],
    [0.702, 0.838],
  ])
  balconies(pin[0], pin[1], 18.9, 86.8, 23, [[0, 0.45]])
  const falls = [
    [-15, -411],
    [8, -415],
    [9, -403],
    [-13, -398],
  ]
  block(falls, 18.9, 63.6, 15, 0xbc886a, 2)
  for (let i = 0; i < 5; i++) {
    const x = -12 + 0.54 * i,
      z = -402 + 5.74 * i
    const path = [
      [x, z - 1],
      [9, z - 3.3],
      [8.1, z + 4.5],
      [x - 0.8, z + 6.8],
    ]
    block(path, 18.9, 61.6 - 5.86 * i, 15 - i * 2, 0xc39476, 2)
    balconies(path[3], path[2], 18.9, 61.6 - 5.86 * i, 15 - i * 2, [[0.3, 0.66]])
  }
  crown(33.2, 86.4, -447.4, 11.7, 11.27, 11.2)
  crown(6.2, 60.4, -405, 7, 9.9, 9.8)
  box(cladding, -11.5, 65.06, -408.1, 8.8, 3.97, 6.8)
}

export const site = definePlace({ id: 'falls-and-pinnacle', origin: [12, -419], floor: 18.9 }, { skin: pinnacle })
