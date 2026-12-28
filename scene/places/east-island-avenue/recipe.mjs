import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-156, -110.22)
  path.lamp(-145.3608565119, -221.5671451671, true)
  path.lamp(-102.5660093056, -217.098663879, true)
  path.lamp(-313.2248782286, -231.2648533172, true)
  path.lamp(-269.630665399, -234.2725726793, true)
  path.lamp(-226.5405549283, -229.6517835717, true)
  path.fixture('picnic_table', -231.4, -168.6, -1.7234456552)
  path.wall(-200.6, -152.6, -209.6, -110.1)
}

const id = 'east-island-avenue'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 6.669,
}, { skin: [street, alongPath] })
