import { mkdir, writeFile } from 'node:fs/promises'
import { Box3, Vector3 } from 'three'
import { load, counts } from '../../oven/asset-compiler/compiler/input.mjs'
import { detail } from '../../oven/asset-compiler/compiler/detail.mjs'
import { save } from '../../oven/asset-compiler/compiler/output.mjs'

const out = 'out/stadium-tiles'
await mkdir(out, { recursive: true })
const scene = await load('out/stadium-three/master.glb')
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

function volume(bounds) {
  const center = bounds.getCenter(new Vector3())
  const half = bounds.getSize(new Vector3()).multiplyScalar(.5).addScalar(.1)
  return { box: [center.x, -center.z, center.y, half.x, 0, 0, 0, half.z, 0, 0, 0, half.y] }
}

const children = []
for (const [key, region] of regions) {
  const primitives = [...region.parts.values()]
  const boundingVolume = volume(region.bounds)
  async function tile(meters) {
    const uri = key + '-' + meters + '.glb'
    const model = await detail({ ...scene, primitives }, meters * 2 * Math.tan(25 * Math.PI / 180) / 900)
    const { bytes } = await save(out + '/' + uri, model)
    console.log(uri, counts(model).triangles, bytes)
    return { boundingVolume, geometricError: 0, content: { uri } }
  }
  const fine = await tile(10)
  if (key === 'spanning') children.push(fine)
  else children.push({ ...await tile(200), geometricError: .2, children: [fine] })
}

const root = { boundingVolume: volume(scene.bounds), geometricError: 400, refine: 'REPLACE', children }
await writeFile(out + '/tileset.json', JSON.stringify({ asset: { version: '1.1' }, geometricError: 400, root }))
