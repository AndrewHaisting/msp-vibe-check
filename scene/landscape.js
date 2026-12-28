import { seedLandscape } from './engine/landscape.js'
import { lightPassage } from './geography/plymouth.js'
import { bruininks } from './trails/bruininks.js'
import { weisman } from './trails/weisman.js'
import { markers } from './trails/markers.js'
import { trussShade } from './trails/truss-shade.js'
import { lightField } from './environment/path-light.js'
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
  seedLandscape(field, 'island-crossings', 'delasalle-stadium', 'delasalle')
  furniture(works, field)
  seedLandscape(field, 'halls-lighthouse', 'boom-shelters', 'boom-marina', 'boom-playground')
  lightPassage(field)
  seedLandscape(field, 'rice-riverwalk', 'north-loop-playground')
  seedLandscape(field, 'bohemian-landing', 'bohemian-flats')
  seedLandscape(field, 'island-homes')
  seedLandscape(field, 'grove-street-flats', 'nicollet-inn', 'friendship-bell', 'nicollet-pavilion')
  seedLandscape(field, 'mill-ruins', 'mills', 'guthrie', 'water-works')
  seedLandscape(field, 'pillsbury', 'main-stairs', 'first-street', 'st-anthony-main')
  seedLandscape(field, 'remembrance-garden', 'gold-medal-park')
  weisman(scene, works, maps, signs, field)
  bruininks(scene, works, maps, signs, field)
  seedLandscape(field, 'education-sciences', 'main-energy-plant')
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
