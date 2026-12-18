import { eastApproach } from './east-approach.js'
import { banks } from './bank.js'
import { crossings } from './reach.js'
import { riparianForest } from './trees.js'
import { city } from './city.js'
import { firstPark } from './first-park.js'
import { thirdAvenue } from './third-avenue.js'
import { publicWorks } from './works.js'
import { stoneArch, upperLock } from './stone-arch.js'

export async function landscape(scene, m, maps, shadows) {
  const structures = publicWorks(scene, shadows)
  structures.add('First Bridge Park', firstPark, true)
  structures.add('Third Avenue Bridge', thirdAvenue)
  structures.add('Stone Arch Bridge', stoneArch)
  structures.add('Upper lock', upperLock)
  const lights = city(scene, m, maps, shadows)
  const lanterns = crossings(scene, m)
  const inland = eastApproach(scene, m)
  const animate = await riparianForest(scene, maps.sprays.value)
  banks(scene, m, maps.gravel.value)
  let phase
  return (t, n) => {
    animate(t, n)
    if (phase === n) return
    structures.setNight(n)
    lights(n)
    lanterns(n)
    inland(n)
    phase = n
  }
}
