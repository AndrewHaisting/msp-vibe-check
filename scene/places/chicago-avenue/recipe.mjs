import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1051.1, 11.9)
  path.lamp(1026.7305352357, -58.8319247129, true)
  path.fixture('stop', 1061.3266873708, -12.7466252584, -0.463647609)
  path.fixture('stop', 1037.7952388053, -0.8306108755, -0.4783524314)
  path.fixture('bicycle_parking', 955, 66.5, 1.083897095)
  path.wall(939.6, -40.1, 943.4, -32.9)
  path.wall(943.4, -32.9, 944.2, -31.4)
  path.fence(1015.2, 104.7, 1004.7, 84.8)
  path.fence(1004.7, 84.8, 1005.9, 84.1)
  path.fence(1005.9, 84.1, 1001.4, 75.5)
  path.fence(1001.4, 75.5, 1000.2, 76.1)
  path.fence(1000.2, 76.1, 997.1, 70.1)
  path.fence(997.1, 70.1, 992.1, 60.9)
  path.fence(1001.1, 59.6, 1005.4, 57.3)
  path.fence(1005.4, 57.3, 1018.7, 82.4)
  path.fence(1018.7, 82.4, 1014.4, 84.8)
  path.fence(1014.4, 84.8, 1001.1, 59.6)
  path.fence(1009, -40.2, 1011.7, -41.5)
}

const id = 'chicago-avenue'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 6.858,
}, { skin: [street, alongPath] })
