import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-746.9239855762, 323.4618882032)
  path.lamp(-716.2058601385, 304.4670129719)
  path.lamp(-686.0779062731, 284.761521456)
  path.lamp(-655.9499524077, 265.05602994)
  path.lamp(-592.6895191564, 233.088609754)
  path.lamp(-745.9493262735, 352.8257367857, true)
  path.lamp(-721.1196419393, 320.2490848364, true)
  path.lamp(-686.1640588871, 296.1670573586, true)
  path.lamp(-650.3270388497, 272.4034718792, true)
  path.lamp(-613.8352110875, 250.9482045477, true)
  path.lamp(-574.2894630452, 238.3634357296, true)
}

const id = 'north-loop-trail'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 7.2,
}, { skin: [street, alongPath] })
