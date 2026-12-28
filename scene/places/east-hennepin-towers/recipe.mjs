import { definePlace } from '../define.mjs'
import { highRise } from '../../library/high-rise.mjs'

function hennepin(context) {
  const { block, box, mortar } = highRise(context)
  block(
    [
      [43, -678],
      [103, -672],
      [106, -697],
      [46, -703],
    ],
    14.9,
    96.8,
    25,
    0xc6c7be,
    3,
  )
  box(mortar, 88, 98.3, -692.1, 29.6, 4.08, 13.73, 0x5c5c5b, -0.092)
  block(
    [
      [-87, -688],
      [-47, -684],
      [-43, -713],
      [-84, -717],
    ],
    12.2,
    69.8,
    18,
    0xa39583,
    1,
  )
  box(mortar, -58.5, 72.8, -703, 22.3, 6.41, 13.2, 0x7a736a, -0.101)
}

export const site = definePlace({ id: 'east-hennepin-towers', origin: [5, -692], floor: 14.9 }, { skin: hennepin })
