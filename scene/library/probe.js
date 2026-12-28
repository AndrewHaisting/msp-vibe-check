import { DataArrayTexture, LinearFilter, RedFormat } from 'three'

export const probeSize = 96
export const probeRows = 24
export const layerBytes = probeSize * probeRows * 24

export function floorSize(rooms) {
  const side = axis => Math.min(1024, Math.max(4, ...rooms.map(r => Math.ceil((r[axis + 3] - r[axis]) * 4) * 4)))
  return [side(0), side(2)]
}

export function shadeMap(rooms, bytes) {
  if (!rooms.length) return null
  const [width, height] = floorSize(rooms)
  if (bytes?.length !== rooms.length * width * height) throw Error('Invalid floor shading')
  const map = new DataArrayTexture(bytes, width, height, rooms.length)
  map.format = RedFormat
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  return map
}

export function probeMap(rooms, bytes) {
  if (!rooms.length) return null
  if (bytes?.length !== rooms.length * layerBytes) throw Error('Invalid reflection atlas')
  const map = new DataArrayTexture(bytes, probeSize, probeRows * 6, rooms.length)
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  return map
}

const maps = new WeakMap()

export function roomMaps(atlas) {
  if (!atlas) return { rooms: [], probes: null, shade: null, release() {} }
  if (!maps.has(atlas)) {
    const { rooms, reflections, floors } = atlas
    maps.set(atlas, { rooms, probes: probeMap(rooms, reflections), shade: shadeMap(rooms, floors), count: 0 })
  }
  const entry = maps.get(atlas)
  entry.count++
  return { ...entry, release() {
    if (--entry.count) return
    maps.delete(atlas)
    entry.probes.dispose()
    entry.shade.dispose()
  } }
}
