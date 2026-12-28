import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1237.6, -1137)
  path.lamp(1158.5, -1088.6)
  path.lamp(1304.3720671528, -1168.2667999563)
  path.lamp(1230.150921069, -1154.9242083858, true)
  path.lamp(1267.5185566449, -1176.0833688271, true)
  path.lamp(1290.712132704, -1041.5643972561, true)
  path.fixture('bicycle_parking', 1290.5, -1160.4, 4.1920199457)
}

const id = 'dinkytown-greenway'
function paintOrder({ start }) {
  const universityApproach = start.x === 1145.5 && start.z === -1098.5
  return universityApproach ? -1 : 0
}

function street(context) {
  pave(context, id, { paintOrder })
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 7.763,
}, { skin: [street, alongPath] })
