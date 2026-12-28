import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-277, -111.83)
  path.lamp(-251, -111.83)
  path.lamp(-185, -110.22)
  path.pool(-227, -108.37, 1.32)
  path.pool(-200.6, -108.37, 1.32)
  path.lamp(-305, -94.17)
  path.lamp(-277, -94.17)
  path.lamp(-251, -94.17)
  path.lamp(-185, -95.78)
  path.pool(-227, -96.75, 1.32)
  path.pool(-200.6, -96.75, 1.32)
  path.fixture('recycling', -294.6, 10.5, 0.0847961745)
  path.fixture('waste_basket', -287.3, 11.6, 0.0847961745)
  path.wall(-288.1, 88, -270.9, 86.2)
  path.wall(-270.9, 86.2, -240.5, 90.3)
  path.wall(-240.5, 90.3, -227.2, 98.9)
  path.wall(-216.9, 53.7, -219.3, 55.1)
  path.wall(-219.3, 55.1, -242.8, 51.9)
  path.wall(-242.8, 51.9, -258, 49.2)
}

const id = 'grove-street'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 9.016,
}, { skin: [street, alongPath] })
