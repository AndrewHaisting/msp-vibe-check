import { university } from './university.js'
import { stone } from './stone.js'
import { locks } from './locks.js'
import { workshop } from './works.js'
import { north } from './north.js'

export function structures(scene) {
  const works = workshop(scene)
  north(works)
  locks(works)
  stone(scene, works)
  university(works)
  scene.userData.spans = works.shadows
  return works
}
