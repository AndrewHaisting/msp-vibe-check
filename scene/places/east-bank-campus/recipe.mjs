import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1966.9380436143, -1142.4311166533, true)
  path.lamp(2043.3272896018, -1121.4028366293, true)
  path.lamp(2062.239933921, -1112.4235560293, true)
  path.lamp(2099.3268284257, -1090.941415962, true)
  path.lamp(2050.8431813517, -1222.0165390775, true)
  path.fixture('bicycle_parking', 2062.1163943199, -1227.1490048856, 5.2513475613)
  path.fixture('bicycle_parking', 1949.3, -1225.2, 0.8515475667)
  path.fixture('bicycle_parking', 1946.5474714722, -1208.6347196451, -0.6778337159)
  path.fixture('bicycle_parking', 1992.1, -1191.6, 2.8289603875)
  path.fixture('bicycle_parking', 1920.6, -1219.4, 0.9380474918)
  path.fixture('bicycle_parking', 2040.6, -1153.6, 2.1327178891)
  path.fixture('bus_stop', 2087.7, -1102, -2.5740550288)
  path.wall(2112.7, -1155.3, 2111.4, -1156)
  path.wall(2111.4, -1156, 2106.7, -1148.2)
  path.wall(2106.7, -1148.2, 2102.2, -1140.9)
  path.wall(2102.2, -1140.9, 2103.6, -1140.1)
}

const id = 'east-bank-campus'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 12.602,
}, { skin: [street, alongPath] })
