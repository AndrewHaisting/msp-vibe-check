import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1490.5722787471, -668.3126916108)
  path.lamp(1513.5840522848, -694.8127185828)
  path.lamp(1576.9804349145, -762.0972838512)
  path.lamp(1582.6167266856, -777.7594927923)
  path.lamp(1605.0908626587, -771.5422565969)
  path.lamp(1495.8614184963, -657.3940704109, true)
  path.lamp(1584.0987571844, -748.4022666484, true)
  path.fixture('stop', 1594.6265971355, -773.4647044395, 0.7446966719)
  path.fixture('bench', 1619.9, -837.8, -1.0906212972)
  path.fence(1449, -736.5, 1450.7, -734.7)
  path.fence(1450.7, -734.7, 1450.7, -732.6)
  path.fence(1450.7, -732.6, 1443.4, -724.1)
  path.fence(1443.4, -724.1, 1445.2, -722.4)
  path.fence(1445.2, -722.4, 1451.5, -716.6)
  path.fence(1451.5, -716.6, 1453.2, -714.2)
  path.fence(1453.2, -714.2, 1456.7, -710.6)
  path.fence(1456.7, -710.6, 1453.5, -707.5)
  path.fence(1506.3, -687.9, 1501.3, -682.3)
  path.fence(1501.3, -682.3, 1496.7, -676.8)
  path.fence(1496.7, -676.8, 1491.2, -669)
  path.fence(1491.2, -669, 1487.2, -662.3)
  path.fence(1604.5, -818.1, 1606.9, -825.6)
  path.fence(1606.9, -825.6, 1616.1, -841.5)
  path.fence(1603.1, -768.6, 1624.7, -793.3)
  path.fence(1624.7, -793.3, 1628.7, -795.7)
  path.fence(1628.7, -795.7, 1634.7, -797.6)
  path.fence(1636.6, -790.5, 1633, -789.5)
  path.fence(1633, -789.5, 1629.6, -787.1)
  path.fence(1629.6, -787.1, 1628.9, -785.6)
  path.fence(1445.2, -722.4, 1440.9, -716.9)
  path.fence(1440.9, -716.9, 1441.2, -713.7)
  path.fence(1441.2, -713.7, 1432, -702.3)
}

const id = 'tenth-avenue-west'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: -4.338,
}, { skin: [street, alongPath] })
