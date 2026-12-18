import { eastApproach } from './east-approach.js'
import { banks } from './bank.js'
import { crossings } from './reach.js'
import { riparianForest } from './trees.js'
import { parkway } from './parkway/terrain.js'
import { city } from './city.js'

export function landscape(scene, m, load) {
  const promenade = parkway(scene, m)
  const lights = city(scene, m)
  const lanterns = crossings(scene, m)
  const inland = eastApproach(scene, m)
  banks(scene, m, load)
  const animate = riparianForest(scene, load)
  let phase
  return (t, n) => {
    animate(t, n)
    promenade(n, t)
    if (phase === n) return
    lights(n)
    lanterns(n)
    inland(n)
    phase = n
  }
}
