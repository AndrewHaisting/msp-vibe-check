import { definePlace } from '../define.mjs'
import { islandRail, railHeight as grade } from '../../geography/rail-bed.js'
import { sides } from '../../library/spans.js'
import { web } from '../../library/webs.js'
import { axes, ballast } from '../../library/island-rail.mjs'

function cut({ make }) {
  const rails = make.sections()
  for (const k of sides) {
    const u = k * 6.88
    const wall = (t, h) => web(t, u, 5, grade(t) + h, 0.631)
    rails.loft(
      0x898174,
      [
        wall(-238, 0.64),
        wall(-180, 2.53),
        wall(-159, 4.42),
        wall(-156, 7.18),
        wall(-140, 7.14),
        wall(-136, 4.31),
        wall(-113, 2.87),
        wall(-49, 0.74),
      ],
      0.76,
      0,
      0.41,
    )
  }
  for (const s of sides) {
    const apron = (t) => web(t, 5.56 * s, grade(t) - 0.645, grade(t) - 0.319, 2.169, 2.169)
    rails.loft(0x8c8377, [apron(-242), apron(-150), apron(-51)], 0.951, 0, 5)
  }
  ballast(make, -297.12, axes[0])
}

export const site = definePlace({
  id: 'nicollet-rail-cut', origin: islandRail.slice(0, 2),
  heading: Math.atan2(islandRail[2], islandRail[3]), floor: grade(-148),
}, { skin: cut })
