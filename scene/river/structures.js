import { clearFloors } from '../geography/floors.js'
import { third } from './third.js'
import { stone } from './stone.js'
import { locks } from './locks.js'
import { workshop } from './works.js'

export function structures(scene, signs) {
  clearFloors()
  const works = workshop(scene)
  third(works,scene)
  locks(works)
  stone(scene, works, signs)
  scene.userData.spans = works.shadows
  return works
}
