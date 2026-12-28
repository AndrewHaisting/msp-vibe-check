import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.fixture('stop', 1515.4776001417, -1294.1795452524, -2.056528698)
  path.fixture('bicycle_parking', 1397.3, -1277.2, 1.1140690225)
  path.fixture('bicycle_parking', 1536.9, -1404.9, -0.512251833)
  path.fixture('bicycle_parking', 1510.3, -1348.7, 1.0623070027)
  path.fixture('bicycle_parking', 1529.9, -1302.7, 2.6376917507)
  path.fixture('bicycle_parking', 1533.8, -1305.4, 2.6376917507)
  path.fixture('bicycle_parking', 1589.9, -1432.9, 1.0571903221)
  path.fixture('bicycle_parking', 1616.7, -1384.9, -2.0788351224)
  path.fixture('bus_stop', 1426.6021586897, -1250.3404738189, -0.521522818)
}

const id = 'dinkytown-approach'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 7.99,
}, { skin: [street, alongPath] })
