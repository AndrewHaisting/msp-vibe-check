import { nicollet } from './nicollet.js'
import { gorge } from './gorge.js'
import { university } from './university.js'
import { third } from './third.js'
import { stone } from './stone.js'
import { locks } from './locks.js'
import { workshop } from './works.js'
import { north } from './north.js'

export function structures(scene) {
  const works = workshop(scene)
  north(works)
  nicollet(works)
  third(works)
  locks(works)
  stone(scene, works)
  university(works)
  gorge(works)
  scene.userData.spans = works.shadows
  return works
}
