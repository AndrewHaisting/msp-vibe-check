import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-1158.1003150507, 397.1580337939)
  path.lamp(-1133.2137581952, 385.2487527255)
  path.lamp(-1086.2712004816, 381.0966657695)
  path.lamp(-1050.3531470997, 383.5243068583)
  path.lamp(-1013.9889314897, 381.7558907279)
  path.lamp(-1079.8212197328, 413.7577024542, true)
  path.lamp(-1102.0052540177, 429.7578908995, true)
  path.lamp(-1063.9953475669, 463.1880951424, true)
  path.lamp(-1022.1528296354, 452.3304510956, true)
  path.lamp(-1092.7983691546, 469.2614977078, true)
  path.lamp(-1104.723640598, 510.0699564729, true)
  path.lamp(-1146.7136305269, 401.3121073349, true)
  path.lamp(-986.0153389833, 443.6911129507, true)
  path.lamp(-1022.3220008642, 436.34, true)
  path.lamp(-1094.5876871882, 412.844948323)
  path.lamp(-1042.2303473012, 434.7560612816)
  path.lamp(-1151.8064646904, 417.8576335781, true)
  path.lamp(-1142.7219749781, 421.8320978272, true)
  path.lamp(-1108.1228536197, 445.8822200738, true)
  path.lamp(-1070.7733646341, 473.1074697147, true)
}

const id = 'plymouth-west-bank'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 7.122,
}, { skin: [street, alongPath] })
