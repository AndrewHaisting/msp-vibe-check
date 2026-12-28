import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.pool(48.23, -31, 1.4)
  path.pool(35.53, -37.9, 0.95)
  path.lamp(-59.7771744541, -212.842419989, true)
  path.lamp(-18.3033272625, -213.8867679896, true)
  path.lamp(0.7825902814, -217.2394446516, true)
  path.lamp(39.4926257186, -68.3513941425)
  path.lamp(36.81078449, -104.2500392062)
  path.lamp(36.0980529267, -140.2429831497)
  path.lamp(-26.3494017735, -114.232909054, true)
  path.lamp(55.5953816332, -150.5005343202, true)
  path.lamp(57.6927177475, -106.7647004008, true)
  path.lamp(58.302964909, -63.7332545008, true)
  path.lamp(55.2622050171, -27.1443365203, true)
  path.lamp(15.1487443265, -21.193208712, true)
  path.lamp(62.3010342804, -70.1748430314, true)
  path.fixture('bicycle_parking', -70, -77, 3.2522498748)
  path.fixture('bicycle_parking', -16.7, -104, 0.0767718913)
  path.fixture('bicycle_parking', -17, -99.7, 3.2183645449)
  path.fixture('bicycle_parking', -20.8, -59.3, 0.1022067181)
  path.fixture('bus_stop', 41.2, -106.7, 1.5509969342)
  path.wall(63.1, -114.7, 57.4, -67.4)
  path.wall(57.4, -67.4, 57.4, -51.7)
  path.wall(57.4, -51.7, 62.4, -52.1)
  path.wall(62.4, -52.1, 63.1, -114.7)
}

const id = 'delasalle-drive'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 6.545,
}, { skin: [street, alongPath] })
