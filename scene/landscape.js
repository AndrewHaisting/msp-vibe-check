import { waterWorks } from './trails/water-works.js'
import { islandTip } from './trails/island-tip.js'
import { northLoop } from './trails/north-loop.js'
import { lightPassage } from './trails/plymouth.js'
import { powerPlant } from './trails/plant.js'
import { flats } from './trails/flats.js'
import { bruininks } from './trails/bruininks.js'
import { weisman } from './trails/weisman.js'
import { firstStreet } from './trails/first.js'
import { mainStairs } from './trails/main-stairs.js'
import { stAnthony } from './trails/st-anthony.js'
import { pillsbury } from './trails/pillsbury.js'
import { schoolGrounds } from './trails/delasalle.js'
import { stadium } from './trails/stadium.js'
import { netting } from './trails/netting.js'
import { crossings as railCrossings } from './trails/rail-crossing.js'
import { markers } from './trails/markers.js'
import { goldMedal } from './trails/medal.js'
import { remembrance } from './trails/garden.js'
import { guthrie } from './trails/guthrie.js'
import { mills } from './trails/mills.js'
import { trussShade } from './trails/truss-shade.js'
import { ruins } from './trails/ruins.js'
import { village } from './trails/houses.js'
import { boom } from './trails/boom.js'
import { lightField } from './trails/light.js'
import { furniture } from './trails/furniture.js'
import { meadow } from './trails/meadow.js'
import { streets } from './trails/streets.js'
import { parkway } from './parkway/terrain.js'
import { talus } from './river/talus.js'
import { eastApproach } from './east-approach.js'
import { structures } from './river/structures.js'
import { terrain } from './river/terrain.js'
import { banks } from './bank.js'
import { crossings } from './reach.js'
import { riparianForest } from './trees.js'
import { city } from './city.js'

export function landscape(scene, m, texture, maps, shadows, night) {
  const { geo } = terrain(scene, maps, shadows, night)
  scene.userData.gravel = m.gravel
  const addPaving = streets(scene, night)
  const field = lightField(scene)
  const signs = markers(scene, night)
  const works = structures(scene, trussShade(scene), signs)
  const wire = netting(scene, night)
  railCrossings(works, field, signs)
  stadium(works, field, wire)
  schoolGrounds(works, field, signs)
  furniture(works, field)
  boom(works, field)
  lightPassage(field)
  northLoop(works,field,signs)
  flats(works, field, wire, signs)
  village(works, field)
  islandTip(works,field,signs)
  ruins(works, field)
  waterWorks(works,field)
  mills(works, field)
  pillsbury(works, field)
  mainStairs(works, field)
  firstStreet(works,field,signs)
  stAnthony(works, field, signs)
  guthrie(scene, works, field)
  remembrance(scene, works, field)
  goldMedal(works, field)
  weisman(scene, works, maps, signs, field)
  bruininks(scene, works, maps, signs, field)
  powerPlant(works, field, wire, signs)
  const promenade = parkway(scene, m)
  const lights = city(scene, m, maps, shadows)
  const lanterns = crossings(scene, m)
  const inland = eastApproach(scene, m)
  const animate = riparianForest(scene, texture)
  works.shade.value = scene.userData.woodlandShade
  banks(scene, m, texture)
  const stones = talus(scene, geo)
  const clock = { value: 0 }
  meadow(scene, night, clock)
  signs.finish()
  wire.finish()
  addPaving()
  let phase
  return (t, n) => {
    clock.value = t
    animate(t, n)
    promenade(n, t)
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
