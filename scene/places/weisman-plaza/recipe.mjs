import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(2290.5150698708, -969.1168094532, true)
  path.fixture('information', 2285.1, -951.6, 3.6979226839)
  path.wall(2301, -987.7, 2294.2, -992)
  path.fence(2248.8, -1022.7, 2246.9, -1030.1)
  path.fence(2246.9, -1030.1, 2242.4, -1035.7)
  path.fence(2242.4, -1035.7, 2238.1, -1037.8)
  path.fence(2238.1, -1037.8, 2233.4, -1038.5)
  path.fence(2286.8, -1014.6, 2278.4, -1019.5)
}

const id = 'weisman-plaza'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 2.456,
}, { skin: [street, alongPath] })
