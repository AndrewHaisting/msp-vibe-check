import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.fixture('stop', 699.7266873708, 178.7533747416, -0.463647609)
  path.fixture('stop', 719.16, 167.28, -0.6435011088)
  path.fixture('information', 616.8, 203.1, -3.0945259903)
  path.fixture('information', 545.4318615501, 194.5935216184, 2.6317594249)
  path.fixture('information', 574.9, 178.7, 2.6523289459)
  path.fixture('bicycle_parking', 587.3, 223.7, -2.9242377674)
  path.fixture('bicycle_parking', 611.7, 210.6, -3.0945259903)
  path.fixture('bicycle_parking', 685, 172.7, 2.6631985243)
  path.fixture('bus_stop', 617.8, 208.4, -2.1341125883)
  path.wall(712.8, 147.3, 700.8, 123.9)
  path.fence(662, 178.1, 662.7, 179.4)
  path.fence(662.7, 179.4, 673.4, 174)
}

const id = 'first-street-south'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 7.426,
}, { skin: [street, alongPath] })
