import { eastApproach } from './east-approach.js'
import { banks } from './bank.js'
import { crossings } from './reach.js'
import { riparianForest } from './trees.js'
import { city } from './city.js'

export async function landscape(scene, m, maps, shadows) {
  const lights = city(scene, m, maps, shadows)
  const lanterns = crossings(scene, m)
  const inland = eastApproach(scene, m)
  const animate = await riparianForest(scene, maps.sprays.value)
  banks(scene, m, maps.gravel.value)
  let phase
  return (t, n) => {
    animate(t, n)
    if (phase === n) return
    lights(n)
    lanterns(n)
    inland(n)
    phase = n
  }
}
