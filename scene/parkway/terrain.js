import { promenade } from '../library/promenade.js'
import { creatures } from './creatures.js'
import { ironwork } from './iron.js'
import { footings } from './footings.js'
import { paths } from '../geography/parkway-paths.js'
import { verge } from './verge.js'
import { railing } from './railing.js'
import { underpass } from './underpass.js'
import { spillLight } from './lighting.js'

export function parkway(parent, m) {
  const { lit, set, night: afterDark } = spillLight()
  const floor = underpass(afterDark)
  const tick = verge(parent, lit, paths().park)
  const impressions = creatures(parent, lit, m.rail.map)
  parent.userData.promenade = promenade(m, lit, floor, impressions)
  const guards = footings(parent, m, floor)
  ironwork(parent, m, floor)
  const lamps = railing(parent, lit, m.rail.map, guards)
  let phase
  return (night, elapsed) => {
    tick(elapsed)
    if (phase === night) return
    phase = night
    set(night)
    lamps(night)
  }
}
