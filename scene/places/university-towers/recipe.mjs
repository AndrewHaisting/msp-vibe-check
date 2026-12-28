import { definePlace } from '../define.mjs'
import { highRise } from '../../library/high-rise.mjs'

function university(context) {
  const { block } = highRise(context)
  block(
    [
      [417, -670],
      [435, -645],
      [465, -675],
      [453, -695],
    ],
    12.6,
    86.7,
    23,
    0x9b968b,
    3,
  )
  block(
    [
      [543, -582],
      [569, -550],
      [605, -566],
      [582, -603],
    ],
    13.1,
    79.06,
    21,
    0x9b8069,
    1,
  )
}

export const site = definePlace({ id: 'university-towers', origin: [502, -612], floor: 12.6 }, { skin: university })
