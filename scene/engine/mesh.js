import * as T from 'three'
import { decode } from './codec.js'
import { bindTraits } from '../library/fabric.js'

export function geometry(page, data) {
  if (!page.surface) return JSON.parse(new TextDecoder().decode(data))
  const { position, traits, index } = decode(data)
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.BufferAttribute(position, 3))
  bindTraits(shape, traits)
  shape.setIndex(new T.BufferAttribute(index, 1))
  shape.boundingBox = new T.Box3(new T.Vector3().fromArray(page.bounds), new T.Vector3().fromArray(page.bounds, 3))
  shape.boundingSphere = shape.boundingBox.getBoundingSphere(new T.Sphere())
  return shape
}

export function placeInstances(mesh, items, size) {
  const matrix = new T.Matrix4()
  const scale = new T.Vector3()
  const color = new T.Color()
  for (const [i, { at, height, width, seed, yaw }] of items.entries()) {
    const y = height / size
    matrix.makeRotationY(yaw ?? seed * 2.399963)
    matrix.scale(scale.set(width * y, y, width * y))
    matrix.setPosition(...at)
    mesh.setMatrixAt(i, matrix)
    if (items[i].disk !== undefined) mesh.setColorAt(i, color.setHex(items[i].disk))
  }
  mesh.computeBoundingBox()
  mesh.computeBoundingSphere()
}

export function assemble(page, shape, material, items) {
  const mesh = items ? new T.InstancedMesh(shape, material, items.length) : new T.Mesh(shape, material)
  if (items) placeInstances(mesh, items, page.size)
  mesh.layers.set(1)
  if (page.surface === 'paint') mesh.renderOrder = 1 + page.tier
  return mesh
}
