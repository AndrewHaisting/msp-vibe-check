import { definePlace } from '../define.mjs'
import { highRise } from '../../library/high-rise.mjs'

function rive(context) {
  const { block, crown, balconies } = highRise(context)
  const rive = [
    [249, -390],
    [247, -373],
    [258, -368],
    [274, -374],
    [294, -387],
    [294, -405],
    [273, -410],
    [267, -393],
  ]
  block(rive, 18.1, 70.6, 17, 0xb5967c, 2)
  const shaft = [
    [259, -391],
    [269, -371],
    [283, -378],
    [294, -388],
    [294, -405],
    [274, -411],
  ]
  block(shaft, 18.2, 91.9, 24, 0xb38b71, 2)
  balconies(shaft[1], shaft[2], 18.2, 91.9, 24, [
    [0.04, 0.51],
    [0.7, 0.92],
  ])
  balconies(shaft[2], shaft[3], 18.2, 91.9, 24, [[0.19, 0.8]])
  crown(271.5, 91.1, -391.5, 11.87, 9.62, 12.8)
}

export const site = definePlace({ id: 'la-rive', origin: [271, -390], floor: 18.2 }, { skin: rive })
