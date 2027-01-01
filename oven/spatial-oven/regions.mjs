import { Box3, Vector3 } from 'three'
import { compile } from '../asset-oven/compile.mjs'

export function volume(bounds) {
  const center = bounds.getCenter(new Vector3())
  const half = bounds.getSize(new Vector3()).multiplyScalar(.5).addScalar(.1)
  return { box: [center.x, -center.z, center.y, half.x, 0, 0, 0, half.z, 0, 0, 0, half.y] }
}

export async function bakeLevels(scene, dir, id, distances, region = false) {
  const boundingVolume = volume(scene.bounds)
  let tile
  for (const meters of distances) {
    const uri = id + '-' + meters + 'm.glb'
    const { pixel } = await compile(scene, meters, dir + '/' + uri, region)
    tile = {
      boundingVolume, geometricError: tile ? pixel : 0, content: { uri },
      extras: { lodDistance: meters },
      ...(tile && { children: [tile] })
    }
  }
  return tile
}

export async function subdivide(scene, out, id, distances) {
  const regions = new Map()
  for (const part of scene.primitives) {
    for (const instance of part.instances) {
      const bounds = part.bounds.clone().applyMatrix4(instance.matrix)
      const { x, z } = bounds.getCenter(new Vector3())
      const size = bounds.getSize(new Vector3())
      const key = Math.max(size.x, size.z) > 60 ? 'spanning' : Math.floor(x / 100) + '_' + Math.floor((z + 50) / 100)
      if (!regions.has(key)) regions.set(key, { bounds: new Box3(), parts: new Map() })
      const region = regions.get(key)
      region.bounds.union(bounds)
      if (!region.parts.has(part)) region.parts.set(part, { ...part, instances: [] })
      region.parts.get(part).instances.push(instance)
    }
  }

  const children = []
  for (const [key, region] of regions) {
    const primitives = [...region.parts.values()]
    const levels = key === 'spanning' ? distances.slice(0, 1) : distances
    const tile = await bakeLevels({ ...scene, primitives, bounds: region.bounds }, out, id + '-' + key, levels, true)
    children.push(tile)
  }
  return { boundingVolume: volume(scene.bounds), geometricError: 400, refine: 'REPLACE', children }
}
