import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1320.148361313, -350.0158727826)
  path.lamp(1343.6667337592, -377.8767873874)
  path.lamp(1365.0481549801, -406.8394327531)
  path.lamp(1382.2390179915, -439.0351285574)
  path.lamp(1294.3769109155, -305.2105360055, true)
  path.lamp(1270.9887833891, -315.0930735008, true)
  path.lamp(1343.0537883633, -360.9616233732, true)
  path.lamp(1368.8764217973, -395.3446366579, true)
  path.lamp(1389.8927461696, -433.963686992, true)
  path.lamp(1287.4521801232, -309.9939512199)
  path.fixture('bicycle_parking', 1324.4, -318.9, 0.5585993153)
  path.fixture('recycling', 1283.8170688313, -328.9555769072, 2.8166875355)
  path.fixture('waste_basket', 1285.8170688313, -329.7555769072, 2.8166875355)
  path.fence(1436, -314.8, 1439.8, -316.8)
  path.fence(1439.8, -316.8, 1442.9, -318.4)
  path.fence(1442.9, -318.4, 1430, -343.1)
  path.fence(1430, -343.1, 1423.1, -339.4)
  path.fence(1423.1, -339.4, 1436, -314.8)
  path.fence(1235, -423, 1241.5, -419.3)
  path.fence(1241.5, -419.3, 1244, -417.6)
  path.fence(1244, -417.6, 1246.8, -415.6)
  path.fence(1246.8, -415.6, 1247.4, -414.9)
  path.fence(1247.4, -414.9, 1253.7, -410.6)
  path.fence(1236.3, -320.3, 1289.7, -338.5)
  path.fence(1289.7, -338.5, 1311.7, -352.3)
  path.fence(1311.7, -352.3, 1326.3, -367.5)
  path.fence(1326.3, -367.5, 1362.7, -416.7)
  path.fence(1362.7, -416.7, 1366.3, -422.7)
  path.fence(1366.3, -422.7, 1382.7, -461.1)
  path.fence(1382.7, -461.1, 1391.7, -482.1)
  path.fence(1333, -491.8, 1325.3, -481.3)
  path.fence(1325.3, -481.3, 1304.6, -453.6)
  path.fence(1304.6, -453.6, 1277.6, -416.7)
  path.fence(1277.6, -416.7, 1253.6, -384.9)
  path.fence(1253.6, -384.9, 1240.2, -366.3)
  path.fence(1382.7, -461.1, 1372.1, -469.7)
  path.fence(1372.1, -469.7, 1358.1, -481.2)
  path.fence(1358.1, -481.2, 1356.5, -479.2)
  path.fence(1356.5, -479.2, 1339.5, -492.6)
  path.fence(1339.5, -492.6, 1336.6, -489)
  path.fence(1336.6, -489, 1333, -491.8)
  path.fence(1240.2, -366.3, 1232.5, -359.7)
  path.fence(1232.5, -359.7, 1222.1, -343.6)
}

const id = 'remembrance-walk'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 4.22,
}, { skin: [street, alongPath] })
