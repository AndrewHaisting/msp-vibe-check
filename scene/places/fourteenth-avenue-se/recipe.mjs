import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1738.3, -1444.3)
  path.lamp(1688.1809201951, -1516.8287067992, true)
  path.lamp(1658.3110590365, -1523.7461966077, true)
  path.lamp(1747.3673251475, -1493.7197639697)
  path.lamp(1732.415825187, -1460.9667616335)
  path.lamp(1721.0831626935, -1419.9929807068)
  path.lamp(1752.5053514002, -1437.5909865653)
  path.wall(1763.6, -1512.1, 1761.5, -1505.4)
  path.wall(1761.5, -1505.4, 1757.7, -1498.6)
  path.wall(1757.7, -1498.6, 1750.1, -1487.8)
  path.wall(1750.1, -1487.8, 1744.8, -1479.5)
  path.wall(1744.8, -1479.5, 1737.8, -1466.8)
  path.wall(1737.8, -1466.8, 1732.4, -1455.7)
}

const id = 'fourteenth-avenue-se'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 7.567,
}, { skin: [street, alongPath] })
