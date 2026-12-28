import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1603.3, -563)
  path.lamp(1625.8, -502.5)
  path.fixture('stop', 1514.7390734655, -484.4857885252, 2.2009324963)
  path.fixture('bicycle_parking', 1565.7, -402.9, 4.2118066745)
}

export const site = definePlace({
  id: 'falls-west-bank', origin: [1575, -460], floor: 7.92,
}, { skin: alongPath })