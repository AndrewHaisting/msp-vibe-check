import { DataArrayTexture, LinearFilter } from 'three'

export const probeSize = 96
export const probeRows = 24
export const layerBytes = probeSize * probeRows * 24

export function probeMap(rooms, bytes) {
  if (!rooms.length) return null
  if (bytes?.length !== rooms.length * layerBytes) throw Error('Invalid reflection atlas')
  const map = new DataArrayTexture(bytes, probeSize, probeRows * 6, rooms.length)
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  return map
}
