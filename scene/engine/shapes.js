import * as T from 'three'
import { arrange, readIndices } from './arrays.js'

function attributes(page, data, shape) {
  const { count, stride, instance } = page
  const stream = instance ? null : new T.InterleavedBuffer(data, stride)
  let offset = 0
  for (const [name, width] of Object.entries(page.attributes)) {
    if (!instance) shape.setAttribute(name, new T.InterleavedBufferAttribute(stream, width, offset))
    else {
      const values = new Float32Array(width * count)
      for (let i = 0, k = offset; i < count; i++, k += stride)
        for (let j = 0; j < width; j++) values[i * width + j] = data[k + j]
      const column = new T.InstancedBufferAttribute(values, width)
      if (name === 'instanceMatrix' || name === 'instanceColor') shape.userData[name] = column
      else shape.setAttribute(name, column)
    }
    offset += width
  }
  if (offset !== stride) throw Error('Invalid tile attribute layout')
}

function instanceShape(page) {
  if (page.instance === 'plane') return new T.PlaneGeometry()
  if (page.instance === 'sphere') return new T.SphereGeometry(.5, page.slices, page.rings)
  return new T.BoxGeometry()
}

export function readShape(page, bytes) {
  const { instance, count, stride, triangles } = page
  const length = stride * count, end = length * 4
  if (!Number.isSafeInteger(length) || !length || bytes.length !== end + (instance ? 0 : 6 * triangles))
    throw Error('Truncated tile geometry')
  const data = new Float32Array(length)
  arrange(bytes, data, 0, length, stride, true)
  const shape = instance ? instanceShape(page) : new T.BufferGeometry()
  attributes(page, data, shape)
  if (!instance) {
    const index = readIndices(bytes, end, 3 * triangles, count)
    shape.setIndex(new T.BufferAttribute(index, 1))
  }
  return shape
}

export function drawShape(page, shape, material) {
  const mesh = page.instance ? new T.InstancedMesh(shape, material, 0) : new T.Mesh(shape, material)
  const bounds = page.instance ? mesh : shape
  if (page.instance) {
    mesh.instanceMatrix = shape.userData.instanceMatrix
    mesh.instanceColor = shape.userData.instanceColor
    mesh.count = page.count
  }
  bounds.boundingBox = new T.Box3(new T.Vector3().fromArray(page.bounds), new T.Vector3().fromArray(page.bounds, 3))
  bounds.boundingSphere = bounds.boundingBox.getBoundingSphere(new T.Sphere())
  if (page.book) {
    mesh.userData.ink = material.paint(page.book)
    mesh.dispose = () => {
      const ink = mesh.userData.ink
      if (material.uniforms.ink.value === ink) material.uniforms.ink.value = null
      ink.dispose()
    }
  }
  if (material?.isMeshStandardMaterial || material?.lights) mesh.receiveShadow = true
  if (material?.userData.tileFade && !shape.attributes.tileOpacity) {
    const amount = new T.InstancedBufferAttribute(new Float32Array([1]), 1, false, page.instance ? page.count : 1)
    shape.setAttribute('tileOpacity', amount.setUsage(T.DynamicDrawUsage))
  }
  if (!page.reflect) mesh.layers.set(1)
  return mesh
}

export function showShape(mesh, amount) {
  mesh.userData.opacity = amount
  const buffer = mesh.geometry.attributes.tileOpacity
  if (!buffer || buffer.array[0] === Math.fround(amount)) return
  buffer.array[0] = amount
  buffer.needsUpdate = true
}

export function shapeSource(page, hit, target) {
  const index = page.instance ? hit.instanceId : hit.faceIndex
  const row = page.ends.findIndex(end => index < end)
  const source = page.sources[row]
  const amber = page.surface === 'amber'
  const shader = page.shader ?? (amber ? 'scene/library/amber.js' : 'scene/library/masonry.js')
  const texture = page.texture ?? (amber ? 'Tinted glass' : 'scene/current.js · waveMap')
  const finish = page.surface
  const cost = { tier: page.tier, role: page.instance ?? page.surface, triangles: page.triangles, meshBytes: page.memory, url: page.url }
  return { site: page.owners?.[row] ?? target.site, tile: target.tile, point: hit.point.toArray(), source, shader, texture, finish, surface: page.surface, cost }
}
