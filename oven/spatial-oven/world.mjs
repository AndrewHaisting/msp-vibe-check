import { readFile, writeFile, mkdir, mkdtemp, rename, rm } from 'node:fs/promises'
import { Box3, MathUtils, Matrix4, Vector3 } from 'three'
import { WGS84_ELLIPSOID as earth } from '3d-tiles-renderer/three'
import { subdivide, volume, bakeLevels } from './regions.mjs'
import { original } from '../asset-oven/compile.mjs'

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

export async function world(distances, split) {
  const places = JSON.parse(await readFile('library/placements.json', 'utf8'))
  if (!places.length) throw Error('Expected at least one placement')
  if (split && !places.some(place => place.asset === split)) throw Error('Unplaced asset: ' + split)
  await mkdir('oven/out', { recursive: true })
  const dir = await mkdtemp('oven/out/.bake-')
  try {
    await buildTiles(places, dir, distances, split)
    await rm('oven/out/world', { recursive: true, force: true })
    await rename(dir, 'oven/out/world')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

async function buildTiles(places, dir, distances, split) {
  const extent = new Box3()
  const children = []
  const baked = new Map()
  for (const { asset, label, ...coordinates } of places) {
    const transform = placement(coordinates)
    if (!baked.has(asset)) {
      const scene = await original(asset)
      const tile = asset === split
        ? await subdivide(scene, dir, asset, distances)
        : await bakeLevels(scene, dir, asset, distances)
      baked.set(asset, { bounds: scene.bounds, tile })
    }
    const { bounds, tile } = baked.get(asset)
    const model = new Matrix4().makeRotationX(-Math.PI / 2).multiply(transform).multiply(new Matrix4().makeRotationX(Math.PI / 2))
    extent.union(bounds.clone().applyMatrix4(model))
    children.push({ ...tile, transform: transform.toArray(), extras: { ...tile.extras, label, ...coordinates } })
    console.log(label, 'east, north, up (m)', transform.elements.slice(12, 15))
  }
  const geometricError = extent.getSize(new Vector3()).length()
  const root = { boundingVolume: volume(extent), geometricError, refine: 'REPLACE', extras: { origin }, children }
  await writeFile(dir + '/tileset.json', JSON.stringify({ asset: { version: '1.1' }, geometricError, root }, null, 2) + '\n')
}
