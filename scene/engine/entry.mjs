import { gunzipSync, gzipSync } from 'node:zlib'
import { Box3, Vector3, Frustum, PerspectiveCamera, Matrix4 } from 'three'
import { camera } from '../navigation.js'
import { readTile } from './packet.js'
import { drawingFrames } from './foundation.js'

function opening() {
  const aspect = 2.1
  const { fov, target } = camera.frame(aspect)
  const lens = new PerspectiveCamera(fov, aspect, .1, 270)
  lens.position.copy(camera.position)
  lens.lookAt(target)
  lens.updateMatrixWorld()
  return new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse))
}

export function entryTiles(tiles, sites, read, embedded = false) {
  const view = opening(), places = drawingFrames(sites)
  const records = new Map()
  function include(page) {
    if (!page?.url || page.slot != null || records.has(page.url)) return
    records.set(page.url, gunzipSync(read(page.url)))
  }
  function prominent(page, id) {
    if (!page.tier) return true
    if (!page.range || !page.bounds) return false
    const frame = places.get(id)
    const reach = page.range * (page.fixedRange || page.ink ? 1 : frame.hold ?? 1)
    const area = new Box3(new Vector3().fromArray(page.bounds), new Vector3().fromArray(page.bounds, 3))
    area.applyMatrix4(frame.frame)
    return view.intersectsBox(area) && area.distanceToPoint(camera.position) < reach * .8
  }
  function seen(part) {
    const frame = places.get(part.id)
    if (!(frame.hold > 1)) return false
    for (const page of part.pages) {
      if (page.tier || !page.bounds) continue
      const area = new Box3(new Vector3().fromArray(page.bounds), new Vector3().fromArray(page.bounds, 3))
      if (view.intersectsBox(area.applyMatrix4(frame.frame))) return true
    }
    return false
  }
  for (const tile of tiles) {
    if (!tile.url || !tile.hold || tile.onlyGround) continue
    const box = new Box3(new Vector3().fromArray(tile.bounds), new Vector3().fromArray(tile.bounds, 3))
    if (!view.intersectsBox(box)) continue
    const raw = gunzipSync(read(tile.url)), parts = readTile(raw)
    if (!parts.some(seen)) continue
    records.set(tile.url, raw)
    for (const part of parts) {
      include(part.atlas)
      include(part.survey)
      for (const page of part.pages) {
        if (!prominent(page, part.id)) continue
        include(page)
        include(page.pattern)
        include(page.ink)
      }
    }
  }
  if (!records.size) return
  if (embedded) return [...records.keys()]
  const table = Buffer.from(JSON.stringify([...records].map(([key, body]) => [key, body.length])))
  const size = Buffer.alloc(4)
  size.writeUInt32LE(table.length)
  return gzipSync(Buffer.concat([size, table, ...records.values()]), { level: 9 })
}
