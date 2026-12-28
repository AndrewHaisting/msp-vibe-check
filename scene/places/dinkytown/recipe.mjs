import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1337.8652579217, -1499.6588111511, true)
  path.lamp(1375.3041052932, -1520.8144403789, true)
  path.lamp(1413.2111177358, -1541.3199092755, true)
  path.lamp(1450.8489176988, -1561.9139631786, true)
  path.lamp(1488.3428573445, -1582.9663856009, true)
  path.lamp(1405.1264521968, -1489.0599328557, true)
  path.lamp(1384.1282498638, -1526.4299149067, true)
  path.lamp(1363.0913086349, -1564.0906308917, true)
  path.lamp(1342.2324163145, -1601.6925804578, true)
  path.lamp(1512.0448196747, -1550.6148692507, true)
}

const id = 'dinkytown'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 10,
}, { skin: [street, alongPath] })
