import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(-981.0283572649, -52.2833862338)
  path.lamp(-1002.731916686, -144.5220868212)
  path.lamp(-879.7223320134, -139.8326454612, true)
  path.lamp(-883.6904004726, -97.199228, true)
}

const id = 'boom-island-entrance'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 2.552,
}, { skin: [street, alongPath] })
