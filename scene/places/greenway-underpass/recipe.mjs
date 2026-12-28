import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1660.7006437693, -1257.2942376272, true)
  path.lamp(1660.9573231242, -1218.1165095078, true)
  path.lamp(1648.0451586261, -1138.8384454151)
  path.lamp(1660.6597574063, -1150.2811746473, true)
  path.lamp(1702.2678279639, -1143.9980283312, true)
  path.lamp(1650.8023781717, -1261.8819714614)
  path.lamp(1644.3479357453, -1227.4787616437)
  path.lamp(1646.2870337033, -1192.2424193156)
  path.lamp(1650.1936667873, -1157.4422443602)
  path.fixture('bicycle_parking', 1671.8, -1150.5, 3.3106938796)
  path.fixture('bicycle_parking', 1692, -1194.5, 0.1976851631)
  path.fixture('bicycle_parking', 1655.4, -1195.1, -2.2741870447)
  path.fixture('bicycle_parking', 1665.5560393984, -1252.2210801641, 1.8370483759)
  path.wall(1625.4, -1226.2, 1612, -1204.4)
  path.wall(1612, -1204.4, 1600.6, -1177.4)
  path.wall(1600.6, -1177.4, 1597.4, -1173.1)
  path.wall(1638, -1179.9, 1636.4, -1191.6)
  path.wall(1636.4, -1191.6, 1635.9, -1199)
  path.wall(1635.9, -1199, 1635.6, -1217.1)
  path.wall(1635.6, -1217.1, 1635.9, -1223.6)
  path.wall(1713.9, -1146.3, 1708.5, -1147.5)
  path.wall(1527.3, -1043.2, 1555.8, -1060.6)
  path.wall(1555.8, -1060.6, 1564.8, -1064.4)
  path.wall(1564.8, -1064.4, 1579.5, -1066.7)
  path.wall(1579.5, -1066.7, 1607.7, -1062.3)
  path.wall(1657.7, -1282, 1651, -1257.7)
  path.wall(1651, -1257.7, 1647.8, -1235.3)
  path.fence(1595.1, -1134.1, 1576.3, -1127.5)
  path.fence(1576.3, -1127.5, 1569.3, -1124.4)
  path.fence(1569.3, -1124.4, 1560.3, -1118)
  path.fence(1560.3, -1118, 1555.9, -1121.3)
  path.fence(1555.9, -1121.3, 1550, -1115.5)
  path.fence(1550, -1115.5, 1546.2, -1119.1)
  path.fence(1546.2, -1119.1, 1529.2, -1121.3)
  path.fence(1529.2, -1121.3, 1512, -1102)
}

const id = 'greenway-underpass'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 3.523,
}, { skin: [street, alongPath] })
