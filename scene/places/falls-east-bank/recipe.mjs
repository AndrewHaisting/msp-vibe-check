import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1246.4, -984.1)
  path.fence(1196.7, -851, 1192.4, -858.2)
  path.fence(1192.4, -858.2, 1179.9, -879.4)
  path.fence(1179.9, -879.4, 1193.2, -887.1)
  path.fence(1193.2, -887.1, 1208.8, -860.8)
  path.fence(1208.8, -860.8, 1196.7, -851)
}

export const site = definePlace({
  id: 'falls-east-bank', origin: [1248, -892], floor: 0.859,
}, { skin: alongPath })