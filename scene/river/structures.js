import { clearFloors } from '../geography/floors.js'
import { third } from './third.js'
import { stone } from './stone.js'
import { workshop } from './works.js'

export function structures(scene, signs) {
  clearFloors()
  const works = workshop(scene)
  third(works,scene)
  stone(scene, works, signs)
  scene.userData.spans = works.shadows
  return works
}
