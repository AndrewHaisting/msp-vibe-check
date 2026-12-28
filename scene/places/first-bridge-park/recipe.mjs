import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(97.4853487587, 311.845544907, true)
  path.lamp(67.724278493, 333.8030860837, true)
  path.wall(88.8, 259, 91.4, 258.8)
  path.wall(91.4, 258.8, 91, 255.7)
  path.wall(91, 255.7, 120.1, 248.1)
  path.wall(120.1, 248.1, 134.2, 242.4)
  path.wall(134.2, 242.4, 157.5, 230)
  path.wall(157.5, 230, 165.2, 225.5)
}

const id = 'first-bridge-park'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 6.95,
}, { skin: [street, alongPath] })
