import { Fittings } from './poses.js'
import { placeInstances } from './instances.js'
import * as T from 'three'
import { decode } from './codec.js'
import { decodeManifest } from './manifest.js'

export function geometry(page, data) {
  if (!page.surface) return decodeManifest(data)
  const { position, normal, traits, index } = decode(data)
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

export function assemble(page, shape, material, items) {
  let mesh
  if (page.lighting) mesh = new Fittings(shape, material, items, page.size)
  else if (items) mesh = new T.InstancedMesh(shape, material, items.length)
  else mesh = new T.Mesh(shape, material)
  if (items) placeInstances(mesh, items, page)
  mesh.layers.set(1)
  if (page.surface === 'paint') mesh.renderOrder = 1 + page.tier
  return mesh
}
