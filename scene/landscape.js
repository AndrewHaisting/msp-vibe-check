import { plantingPlan } from './engine/landscape.js'
import { lightField } from './environment/path-light.js'
import { meadow } from './library/meadow.js'
import { reservePavement } from './geography/paving.js'
import { clearStrips, markStrip } from './geography/lines.js'
import { talus } from './river/talus.js'
import { eastApproach } from './east-approach.js'
import { terrain } from './river/terrain.js'
import { banks } from './bank.js'
import { crossings } from './reach.js'
import { riparianForest } from './engine/island-trees.js'
import { city } from './engine/city.js'

export function landscape(scene, m, texture, maps, shadows, night, foliage, resident) {
  const { geo } = terrain(scene, maps, shadows, night)
  scene.userData.gravel = m.gravel
  clearStrips()
  reservePavement(markStrip)
  lightField(scene)
  const plan = plantingPlan(resident, markStrip)
  scene.userData.spans = plan.bridges
  city(scene, maps, shadows, resident, night)
  const lanterns = crossings(scene, m)
  const inland = eastApproach(scene, m)
  const animate = riparianForest(scene, foliage, plan, resident)
  banks(scene, m, texture)
  const stones = talus(scene, geo)
  const clock = { value: 0 }
  meadow(scene, night, clock, plan, resident)
  clearStrips()
  let phase
  return (t, n) => {
    clock.value = t
    animate(t, n)
    resident.update(t)
    if (phase === n) return
    stones(n)
    lanterns(n)
    inland(n)
    phase = n
  }
}
