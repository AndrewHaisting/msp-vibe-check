import { relief } from '../river/relief.js'
import { ground, indexGround, nearbyFaces } from '../river/ground.js'

export function terrainHeight(x, z) {
  if (!nearbyFaces) {
    const { xyz, index } = relief()
    indexGround(xyz, index)
  }
  return ground(x, z)
}
