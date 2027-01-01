import { readFile, writeFile } from 'node:fs/promises'
import { Box3, MathUtils, Matrix4, Vector3 } from 'three'
import { WGS84_ELLIPSOID as earth } from '3d-tiles-renderer/three'
import { subdivide, volume } from './regions.mjs'
import { load } from '../asset-compiler/compiler/input.mjs'

const radians = MathUtils.degToRad
const origin = { latitude: 44.98, longitude: -93.26 }
const toLocal = earth.getEastNorthUpFrame(radians(origin.latitude), radians(origin.longitude), 0, new Matrix4()).invert()

function placement({ latitude, longitude, heading }) {
  if (![latitude, longitude, heading].every(Number.isFinite) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    throw Error('Expected latitude, longitude and heading in degrees')
  }
  const point = earth.getCartographicToPosition(radians(latitude), radians(longitude), 0, new Vector3())
  point.applyMatrix4(toLocal).setZ(0)
  return new Matrix4().makeRotationZ(-radians(heading)).setPosition(point)
}

function landmark(bounds, levels) {
  const boundingVolume = volume(bounds)
  let tile
  for (const { uri, meters, pixel } of levels) {
    tile = {
      boundingVolume, geometricError: tile ? pixel : 0, content: { uri },
      extras: { lodDistance: meters },
      ...(tile && { children: [tile] })
    }
  }
  return tile
}

export async function world(places, dir) {
  const extent = new Box3()
  const children = []
  for (const { name, label, folder, tiled, levels } of places) {
    const coordinates = JSON.parse(await readFile(folder + '/placement.json', 'utf8'))
    const transform = placement(coordinates)
    const scene = await load('out/' + name + '/master.glb')
    const model = new Matrix4().makeRotationX(-Math.PI / 2).multiply(transform).multiply(new Matrix4().makeRotationX(Math.PI / 2))
    extent.union(scene.bounds.clone().applyMatrix4(model))
    const tile = tiled ? await subdivide(scene, dir) : landmark(scene.bounds, levels)
    children.push({ ...tile, transform: transform.toArray(), extras: { ...tile.extras, label, ...coordinates } })
    console.log(label, 'east, north, up (m)', transform.elements.slice(12, 15))
  }
  const geometricError = extent.getSize(new Vector3()).length()
  const root = { boundingVolume: volume(extent), geometricError, refine: 'REPLACE', extras: { origin }, children }
  await writeFile(dir + '/tileset.json', JSON.stringify({ asset: { version: '1.1' }, geometricError, root }, null, 2) + '\n')
}
