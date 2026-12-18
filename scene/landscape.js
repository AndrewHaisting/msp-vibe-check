import { talus } from './river/talus.js'
import { eastApproach } from './east-approach.js'
import { structures } from './river/structures.js'
import { terrain } from './river/terrain.js'
import { banks } from './bank.js'
import { crossings } from './reach.js'
import { riparianForest } from './trees.js'
import { city } from './city.js'

export async function landscape(scene, m) {
  const { geo } = terrain(scene)
  const works = structures(scene)
  const lights = city(scene, m)
  const lanterns = crossings(scene, m)
  const inland = eastApproach(scene, m)
  const [animate] = await Promise.all([riparianForest(scene), banks(scene, m)])
  const stones = talus(scene, geo)
  let phase
  return (t, n) => {
    animate(t, n)
    for (const advance of works.animations) advance(t)
    if (phase === n) return
    works.setNight(n)
    lights(n)
    stones(n)
    lanterns(n)
    inland(n)
    phase = n
  }
}
