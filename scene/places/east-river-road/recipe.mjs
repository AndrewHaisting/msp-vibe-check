import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1687.3474453163, -1287.0165092022, true)
  path.lamp(1704.4154592224, -1395.9555141569)
  path.lamp(1691.9752863771, -1361.2473057665)
  path.lamp(1677.6795596769, -1328.2074480471)
  path.lamp(1663.4092166688, -1295.1743945642)
  path.fixture('bicycle_parking', 1750.9, -1252, 4.648191604)
  path.fixture('bicycle_parking', 1768, -1401.9, 3.4719719488)
  path.fixture('bicycle_parking', 1922.8, -1297.8, 6.2444949471)
  path.fixture('bicycle_parking', 1752.5, -1283.3, 5.2028500849)
  path.fixture('bicycle_parking', 1764.7, -1311, 0.00724625)
  path.fixture('bench', 1780.7, -1398.7, 3.4719719488)
  path.fixture('waste_basket', 1763.3, -1403.3, 3.4719719488)
  path.wall(1709.7, -1403, 1673.4, -1318.6)
  path.wall(1673.4, -1318.6, 1672, -1315.4)
  path.wall(1672, -1315.4, 1657.7, -1282)
  path.fence(1744.3, -1416.6, 1745.9, -1417.4)
  path.fence(1745.9, -1417.4, 1747.1, -1418.5)
  path.fence(1747.1, -1418.5, 1747.8, -1419.6)
  path.fence(1747.8, -1419.6, 1748.2, -1420.8)
  path.fence(1748.2, -1420.8, 1748.3, -1422.1)
  path.fence(1748.3, -1422.1, 1748.1, -1423.6)
  path.fence(1748.1, -1423.6, 1747.1, -1425.6)
}

const id = 'east-river-road'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 10.451,
}, { skin: [street, alongPath] })
