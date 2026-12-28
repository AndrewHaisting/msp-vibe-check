import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(2205.8751293085, -701.5219724782)
  path.lamp(2241.066473678, -693.4650793164)
  path.lamp(2274.2216928915, -679.9361754955)
  path.lamp(2147.0619062174, -719.4806543625, true)
  path.lamp(2185.9405639509, -700.3437204702, true)
  path.lamp(2226.1786217117, -684.3087759385, true)
  path.lamp(2267.8845414031, -672.2029356793, true)
  path.fixture('information', 2218.2, -705.8, 0.1114246807)
  path.fence(2145.7, -739.4, 2190.5, -716)
  path.fence(2190.5, -716, 2197.6, -714.1)
  path.fence(2197.6, -714.1, 2237.1, -705.4)
  path.fence(2237.1, -705.4, 2245.3, -702.1)
  path.fence(2245.3, -702.1, 2262.6, -692.8)
  path.fence(2262.6, -692.8, 2279.4, -688.3)
  path.fence(2279.4, -688.3, 2310.8, -700.6)
  path.fence(2310.8, -700.6, 2319.2, -720)
}

const id = 'washington-west-bank'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: -14.848,
}, { skin: [street, alongPath] })
