import { definePlace } from '../define.mjs'
import { islandRail, railHeight as grade } from '../../geography/rail-bed.js'
import { axes, ballast } from '../../library/island-rail.mjs'

function approach({ make }) {
  ballast(make, axes[7], 251)
}

export const site = definePlace({
  id: 'west-river-rail-approach', origin: islandRail.slice(0, 2),
  heading: Math.atan2(islandRail[2], islandRail[3]), floor: grade(202),
}, { skin: approach })
