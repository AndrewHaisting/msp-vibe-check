import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1307.7090075735, -1138.2736574312, true)
  path.lamp(1328.2179308692, -1062.5956859469, true)
  path.lamp(1365.7195816221, -1083.6258286449, true)
  path.lamp(1403.2065108826, -1104.6907315551, true)
  path.lamp(1312.1313822573, -1199.8255178844, true)
  path.lamp(1349.6505078727, -1220.9592163726, true)
  path.lamp(1387.132868033, -1242.0322483521, true)
  path.fixture('bicycle_parking', 1311.8, -1172.8, 1.055100638)
  path.wall(1509.6, -1029.4, 1512.9, -1032.2)
  path.wall(1512.9, -1032.2, 1515.8, -1034.7)
  path.wall(1515.8, -1034.7, 1517.1, -1035.8)
  path.wall(1517.1, -1035.8, 1527.3, -1043.2)
  path.wall(1330, -1138.7, 1353.8, -1096.3)
  path.wall(1353.8, -1096.3, 1353.2, -1095.1)
  path.wall(1484.5, -976, 1483.4, -981.2)
  path.wall(1483.4, -981.2, 1484.9, -983.5)
  path.wall(1484.9, -983.5, 1486.5, -985.9)
  path.wall(1486.5, -985.9, 1494.6, -985.8)
  path.fence(1529.8, -1017.2, 1517.7, -1030)
  path.fence(1512, -1102, 1491.5, -1079.9)
  path.fence(1491.5, -1079.9, 1480.9, -1069.4)
  path.fence(1480.9, -1069.4, 1466.4, -1054.9)
  path.fence(1466.4, -1054.9, 1471.6, -1045.4)
  path.fence(1471.6, -1045.4, 1479.6, -1032.1)
  path.fence(1479.6, -1032.1, 1458, -1022.3)
  path.fence(1458, -1022.3, 1429.8, -1016.7)
  path.fence(1429.8, -1016.7, 1414.9, -1004.2)
  path.fence(1516.4, -1005.9, 1510.8, -1001.2)
  path.fence(1510.8, -1001.2, 1471.9, -986.4)
  path.fence(1471.9, -986.4, 1474.7, -984.1)
  path.fence(1474.7, -984.1, 1463.6, -970.6)
  path.fence(1463.6, -970.6, 1456.5, -975.7)
  path.fence(1456.5, -975.7, 1449.9, -980.7)
  path.fence(1449.9, -980.7, 1465.6, -1008.1)
}

const id = 'tenth-avenue-east'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: -3.001,
}, { skin: [street, alongPath] })
