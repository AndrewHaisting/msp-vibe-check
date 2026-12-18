import { workshop } from './works.js'
import { north } from './north.js'

export function structures(scene) {
  const works = workshop(scene)
  north(works)
  scene.userData.spans = works.shadows
  return works
}
