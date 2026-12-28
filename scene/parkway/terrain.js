import { anchorMaterials } from '../library/anchors.js'
import { railingMaterials } from '../library/quay-iron.js'
import { promenade } from '../library/promenade.js'
import { creatures } from './creatures.js'
import { paths } from '../geography/parkway-paths.js'
import { verge } from './verge.js'
import { underpass } from './underpass.js'
import { spillLight } from '../library/lamp-row.js'

export function parkway(parent, m) {
  const { lit, set, update, night: afterDark } = spillLight()
  const floor = underpass(afterDark)
  const tick = verge(parent, lit, paths().park)
  const impressions = creatures(parent, lit, m.rail.map)
  parent.userData.lampRow = update
  parent.userData.promenade = {
    ...promenade(m, lit, floor, impressions),
    ...anchorMaterials(m, floor),
    ...railingMaterials(lit, m.rail.map),
  }
  let phase
  return (night, elapsed) => {
    tick(elapsed)
    if (phase === night) return
    phase = night
    set(night)
  }
}
