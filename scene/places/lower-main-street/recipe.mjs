import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(994.2949626693, -651.6751423572)
  path.lamp(998.0015326997, -641.5180324764, true)
  path.lamp(999.8000019243, -670.629307227, true)
  path.lamp(1019.5330571155, -632.8916599222)
  path.wall(1102.4, -657.9, 1109.1, -655)
  path.wall(1109.1, -655, 1136.9, -714.9)
  path.wall(1136.9, -714.9, 1124, -721.6)
  path.wall(1124, -721.6, 1105, -718.7)
  path.wall(1105, -718.7, 1097.8, -711.5)
  path.wall(1097.8, -711.5, 1077.2, -669.5)
}

export const site = definePlace({
  id: 'lower-main-street', origin: [1098, -708], floor: -4.147,
}, { skin: alongPath })