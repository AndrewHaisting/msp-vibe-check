import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-363, -94.17)
  path.lamp(-332, -94.17)
  path.lamp(-460.0220889468, -142.7223854008, true)
  path.lamp(-430.4623827387, -174.7848340408, true)
  path.lamp(-394.6493422016, -200.344841845, true)
  path.lamp(-355.5402698423, -220.7787507321, true)
  path.lamp(-492.2157862462, -92.4624509787, true)
  path.lamp(-469.3418079744, -130.3575057244, true)
  path.fixture('recycling', -467.1, -133.4, -0.9222191195)
  path.fixture('waste_basket', -465.0419219521, -135.3107561293, -0.9222191195)
}

const id = 'west-island-avenue'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 8.08,
}, { skin: [street, alongPath] })
