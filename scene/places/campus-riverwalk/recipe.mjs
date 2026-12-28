import { trailheads } from '../../geography/walks.mjs'
import { pave } from '../../library/pave.mjs'
import { definePlace } from '../define.mjs'
import { streetFurniture } from '../../library/street-furniture.mjs'

function alongPath(context) {
  const path = streetFurniture(context)
  path.lamp(1840.1835866614, -1164.8557849205, true)
  path.lamp(1883.1236720283, -1164.74762066, true)
  path.lamp(1926.7903854688, -1157.0512804227, true)
  path.lamp(1744.0030367387, -1152.0259349758, true)
  path.fixture('stop', 1782.6293688832, -1176.3743101763, 1.7273982038)
  path.fixture('bicycle_parking', 1878.7, -1184.8, 1.2153283968)
  path.fixture('bicycle_parking', 1890.7, -1201.6, 2.6944529789)
}

const id = 'campus-riverwalk'
function street(context) {
  pave(context, id)
}

export const site = definePlace({
  id, origin: trailheads[id], floor: 12.4,
}, { skin: [street, alongPath] })
