import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(760.9372155009, -1093.1017960483, true)
  path.lamp(739.8296152776, -1130.5647005381, true)
  path.lamp(739.0369303609, -1164.0914951401, true)
  path.lamp(776.2702809028, -1185.6014372002, true)
  path.lamp(813.5036314446, -1207.1113792602, true)
  path.lamp(851.053790226, -1228.3763434993, true)
  path.lamp(888.6333757075, -1249.1192771642, true)
  path.lamp(636.4822222188, -1107.5705425667, true)
  path.lamp(674.1611951802, -1128.2899778045, true)
  path.lamp(711.8401681416, -1149.0094130423, true)
  path.lamp(856.5113122918, -1181.6745723396, true)
  path.lamp(835.4637419629, -1219.1549544718, true)
  path.lamp(814.3621738446, -1256.6393215936, true)
  path.lamp(793.2751200635, -1294.1137950766, true)
  path.lamp(685.3024507256, -1246.0676139976, true)
  path.lamp(706.4636206208, -1208.6349425906, true)
  path.lamp(727.6247905161, -1171.2022711836, true)
}

const id = 'fifth-street-se'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 8.953,
}, { skin: [street, alongPath] })
