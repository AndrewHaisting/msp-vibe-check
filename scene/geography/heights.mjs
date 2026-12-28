import { relief } from '../river/relief.js'
import { ground, indexGround, nearbyFaces } from './ground.js'

export function prepareTerrain() {
  if (!nearbyFaces) {
    const { xyz, index } = relief()
    indexGround(xyz, index)
  }
}

export function terrainHeight(x, z) {
  prepareTerrain()
  return ground(x, z)
}
