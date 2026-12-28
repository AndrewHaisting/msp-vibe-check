import { definePlace } from '../define.mjs'
import { islandRail, railHeight as grade } from '../../geography/rail-bed.js'
import { ballast } from '../../library/island-rail.mjs'

function approach({ make }) {
  ballast(make, -440, -365.7)
}

export const site = definePlace({
  id: 'main-street-rail-approach', origin: islandRail.slice(0, 2),
  heading: Math.atan2(islandRail[2], islandRail[3]), floor: grade(-399),
}, { skin: approach })
