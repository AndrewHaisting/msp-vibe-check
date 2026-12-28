import { clearFloors } from '../geography/floors.js'
import { trailBridges } from '../trails/crossings.js'
import { nicollet } from './nicollet.js'
import { gorge } from './gorge.js'
import { university } from './university.js'
import { third } from './third.js'
import { stone } from './stone.js'
import { locks } from './locks.js'
import { workshop } from './works.js'
import { plymouthAvenue } from './plymouth.js'

export function structures(scene, cast = () => () => {}, signs) {
  clearFloors()
  const works = workshop(scene)
  plymouthAvenue(scene,works,signs)
  nicollet(works)
  third(works,scene)
  locks(works)
  stone(scene, works, signs)
  university(works,scene,signs)
  gorge(works)
  trailBridges(works, cast)
  scene.userData.spans = works.shadows
  return works
}
