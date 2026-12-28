import { formedShape } from '../library/porcelain/forms.js'
import * as T from 'three'
import { sortParts, partCount, smallReflection } from '../footprint.js'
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

function template(page) {
  if (page.instance === 'form') return formedShape(page.form, globalThis.matchMedia?.('(pointer: coarse)').matches)
  if (page.instance === 'pattern') return new T.BufferGeometry()
  if (page.instance === 'cylinder') return new T.CylinderGeometry(.5, .5, 1, page.slices)
  if (page.instance === 'plane') return new T.PlaneGeometry()
  if (page.instance === 'sphere') return new T.SphereGeometry(.5, page.slices, page.rings)
  if (page.instance === 'box') return new T.BoxGeometry()
  throw Error('Unknown model type ' + page.instance)
}

export function instanceShape(page, data) {
  const shape = template(page)
  attributes(page, data, shape)
  const { proxy, mirror } = shape.userData
  if (proxy || mirror) shape.addEventListener('dispose', () => {
    proxy?.dispose()
    mirror?.dispose()
  })
  return shape
}

export function readShape(page, bytes) {
  const { instance, count, stride, triangles } = page
  const length = stride * count, end = length * 4
  const width = instance ? 0 : page.width ?? 2
  if (!Number.isSafeInteger(length) || !length || ![0, 2, 4].includes(width) ||
      bytes.length !== end + width * 3 * triangles)
    throw Error('Truncated tile geometry')
  const data = new Float32Array(length)
  arrange(bytes, data, 0, length, stride, true)
  if (instance) return instanceShape(page, data)
  const shape = new T.BufferGeometry()
  attributes(page, data, shape)
  if (width === 2) shape.setIndex(new T.BufferAttribute(readIndices(bytes, end, 3 * triangles, count), 1))
  if (width === 4) {
    const index = new Uint32Array(3 * triangles)
    arrange(bytes.subarray(end), index, 0, index.length, 1, true)
    if (index.some(i => i >= count)) throw Error('Invalid model index')
    shape.setIndex(new T.BufferAttribute(index, 1))
  }
  return shape
}

function instanceGeometry(pattern, transforms) {
  const shape = new T.BufferGeometry()
  shape.setIndex(pattern.index)
  Object.assign(shape.attributes, pattern.attributes, transforms.attributes)
  shape.userData = transforms.userData
  pattern.userData.references = (pattern.userData.references ?? 0) + 1
  return shape
}

const drawn = new WeakMap()

function releaseInstance(pattern, shape) {
  const owner = drawn.get(pattern)
  const last = --pattern.userData.references === 0
  if (owner !== shape) {
    if (owner || !last) {
      shape.setIndex(null)
      for (const name of Object.keys(pattern.attributes)) shape.deleteAttribute(name)
    }
    shape.dispose()
  }
  if (last && owner) {
    drawn.delete(pattern)
    owner.dispose()
  }
}

export function drawShape(page, shape, material, asset) {
  if (page.pattern) {
    if (!asset) throw Error('Missing model ' + page.pattern.url)
    shape = instanceGeometry(asset, shape)
  }
  const mesh = page.instance ? new T.InstancedMesh(shape, material, 0) : new T.Mesh(shape, material)
  if (page.pattern) {
    const remember = () => {
      if (!drawn.has(asset)) drawn.set(asset, shape)
    }
    mesh.onBeforeRender = remember
    mesh.onBeforeShadow = remember
    const release = () => {
      mesh.removeEventListener('dispose', release)
      releaseInstance(asset, shape)
    }
    mesh.addEventListener('dispose', release)
  }
  const bounds = page.instance ? mesh : shape
  if (page.instance) {
    mesh.instanceMatrix = shape.userData.instanceMatrix
    mesh.instanceColor = shape.userData.instanceColor ?? null
    mesh.count = page.count
  }
  bounds.boundingBox = new T.Box3(new T.Vector3().fromArray(page.bounds), new T.Vector3().fromArray(page.bounds, 3))
  bounds.boundingSphere = bounds.boundingBox.getBoundingSphere(new T.Sphere())
  if (page.book || page.ink) {
    mesh.userData.ink = page.ink ? asset : material.paint(page.book)
    mesh.dispose = () => {
      const ink = mesh.userData.ink
      if (material.uniforms.ink.value === ink) material.uniforms.ink.value = null
      if (!page.ink) ink.dispose()
    }
  }
  if (material?.isMeshStandardMaterial || material?.lights) mesh.receiveShadow = true
  if (material?.userData.tileFade && !shape.attributes.tileOpacity) {
    const amount = new T.InstancedBufferAttribute(new Float32Array([0, 1]), 2, false, page.instance ? page.count : 1)
    shape.setAttribute('tileOpacity', amount.setUsage(T.DynamicDrawUsage))
    for (const alt of [shape.userData.proxy, shape.userData.mirror]) alt?.setAttribute('tileOpacity', amount)
  }
  if (material?.steady) mesh.userData.transition = material
  mesh.renderOrder = page.order ?? 0
  mesh.layers.set(1)
  if (page.reflect === 'mirror') mesh.layers.set(2)
  else if (page.reflect) mesh.layers.enable(0)
  return mesh
}

export function scaleReflection(mesh, register, frame) {
  const original = mesh.geometry, data = original.userData
  if (!data.fitting) {
    mesh.computeBoundingSphere()
    const mapping = {}
    const widths = sortParts(mesh, mapping)
    data.fitting = { sphere: mesh.boundingSphere.clone(), widths, order: mapping.order }
  }
  const { sphere, widths } = data.fitting
  const count = mesh.count
  const world = sphere.clone().applyMatrix4(frame)
  mesh.userData.retire = register?.(mesh, world, widths)
  mesh.userData.filterReflection = (eye, pixels, height) => {
    const d = sphere.distanceToPoint(eye)
    if (data.proxy) mesh.geometry = d < data.focus * pixels ? original : data.proxy
    if (mesh.material.userData.keepLights) return
    const scale = Math.min(6, .84 * pixels / height)
    const threshold = d / pixels
    if (widths) mesh.count = Math.min(count, partCount(widths, threshold * .445 - .023))
    const minor = smallReflection(d, sphere.radius, scale, pixels)
    if (minor || widths && widths[0] < threshold * 1.28 - .046) mesh.layers.disable(0)
    else mesh.layers.enable(0)
  }
}

export function showShape(mesh, amount, lower = 0) {
  mesh.userData.opacity = Math.max(0, amount - lower)
  const transition = mesh.userData.transition
  if (transition) mesh.material = amount === 1 && lower === 0 ? transition.steady : transition
  const buffer = mesh.geometry.attributes.tileOpacity
  if (!buffer || buffer.array[0] === Math.fround(lower) && buffer.array[1] === Math.fround(amount)) return
  buffer.setXY(0, lower, amount)
  buffer.needsUpdate = true
}

export function shapeSource(page, hit, target) {
  const index = page.instance ? hit.object?.geometry.userData.fitting?.order?.[hit.instanceId] ?? hit.instanceId : hit.faceIndex
  const row = page.rows?.[index] ?? page.ends.findIndex(end => index < end)
  const source = page.sources[row]
  const amber = page.surface === 'amber'
  const shader = page.shader ?? (amber ? 'scene/library/amber.js' : 'scene/library/masonry.js')
  const texture = page.texture ?? (amber ? 'Tinted glass' : 'scene/current.js · waveMap')
  const finish = page.surface
  const part = page.parts?.[row] ?? page
  const cost = { tier: part.tier, role: part.instance ?? part.surface, triangles: part.triangles,
    meshBytes: part.memory + (part.resident ? 0 : part.pattern?.memory ?? 0), url: part.url }
  if (part.ink) cost.textureBytes = part.ink.memory
  return { site: page.owners?.[row] ?? target.site, tile: page.tiles?.[row] ?? target.tile, point: hit.point.toArray(), source, shader, texture, finish, surface: page.surface, cost }
}
