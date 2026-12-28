import { readSheets } from './surfaces.js'
import { drawShape, readShape } from './shapes.js'
import { readDistant } from './range.js'
import { readTile } from './packet.js'
import { environment } from '../environment/calendar.js'
import { InstanceBatch } from './poses.js'
import { placeInstances } from './instances.js'
import * as T from 'three'
import { decode } from './codec.js'
import { decodeManifest } from './manifest.js'

export function geometry(page, data) {
  if (page.type === 'pattern') return readShape(page, data)
  if (page.type === 'distant') return readDistant(page, data)
  if (page.type === 'drape') return readSheets(page, data)
  if (page.type === 'tile') return readTile(data, environment.month)
  if (!page.surface) return decodeManifest(data, environment.month)
  if (page.attributes) return readShape(page, data)
  const { position, normal, traits, index } = decode(data)
  if (environment.bare && ['foliage', 'plant', 'stems'].includes(page.surface)) {
    for (let k = 0; k < index.length; k += 3) {
      if (traits[index[k] * 8 + 4] === 18) index[k + 1] = index[k + 2] = index[k]
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.BufferAttribute(position, 3))
  shape.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  const packed = new T.InterleavedBuffer(traits, 8)
  shape.setAttribute('paint', new T.InterleavedBufferAttribute(packed, 4, 0, true))
  shape.setAttribute('trait', new T.InterleavedBufferAttribute(packed, 4, 4))
  shape.setIndex(new T.BufferAttribute(index, 1))
  shape.boundingBox = new T.Box3(new T.Vector3().fromArray(page.bounds), new T.Vector3().fromArray(page.bounds, 3))
  shape.boundingSphere = shape.boundingBox.getBoundingSphere(new T.Sphere())
  return shape
}

export function assemble(page, shape, material, items, pattern) {
  if (page.attributes) return drawShape(page, shape, material, pattern)
  const mesh = items ? new InstanceBatch(shape, material, items, page.size) : new T.Mesh(shape, material)
  if (items) placeInstances(mesh, items, page)
  mesh.layers.set(1)
  if (page.surface === 'paint') mesh.renderOrder = 1 + page.tier
  return mesh
}
