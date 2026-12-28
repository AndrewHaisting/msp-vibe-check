import { definePlace } from '../define.mjs'
import { highRise } from '../../library/high-rise.mjs'

function terrace(context) {
  const { block, box, mortar } = highRise(context)
  block(
    [
      [397, -508],
      [411, -488],
      [437, -517],
      [438, -530],
      [425, -529],
    ],
    14,
    54.8,
    12,
    0xbba788,
    1,
  )
  box(mortar, 418, 57.5, -511, 10, 6.76, 12, 0x938076, -0.14)
}

export const site = definePlace({ id: 'university-terrace', origin: [418, -511], floor: 14 }, { skin: terrace })
