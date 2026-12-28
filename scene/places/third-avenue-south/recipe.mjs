import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(419, 132.8)
  path.lamp(520.0389312349, 138.5051460421, true)
  path.lamp(453.0748468674, 172.9243415931, true)
  path.lamp(370.7150405151, 213.6472675417, true)
  path.lamp(408.5930910934, 193.2940544198, true)
  path.lamp(464.8732149778, 204.18996377, true)
  path.lamp(455.480370816, 127.3916682629)
  path.lamp(480.9890020386, 116.5140823981)
  path.lamp(513.058036119, 100.2302175844)
  path.fixture('waste_basket', 530, 106, 2.7207204926)
  path.fixture('bus_stop', 483.3, 237.4, 2.6281936025)
  path.fence(450.6, 13.6, 453.9, 9.2)
  path.fence(453.9, 9.2, 454.6, 8.1)
  path.fence(454.6, 8.1, 455.3, 7.5)
  path.fence(455.3, 7.5, 456, 7.1)
  path.fence(456, 7.1, 469.7, 0.6)
  path.fence(469.7, 0.6, 483.7, -6.1)
  path.fence(405.1, 18.9, 387.9, 15.2)
  path.fence(387.9, 15.2, 368.7, 15.1)
}

const id = 'third-avenue-south'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 0.974,
}, { skin: [street, alongPath] })
