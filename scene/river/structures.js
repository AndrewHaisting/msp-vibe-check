import { locks } from './locks.js'
import { workshop } from './works.js'
import { north } from './north.js'

export function structures(scene) {
  const works = workshop(scene)
  north(works)
  locks(works)
  scene.userData.spans = works.shadows
  return works
}
