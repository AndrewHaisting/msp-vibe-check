import { DataTexture, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Mesh, RGBAFormat } from 'three'

export const poseMask = 2 ** 20 - 1

export function layout(length) {
  if (length > poseMask + 1) throw Error('Too many poses in one tile layer')
  const width = Math.min(256, length)
  return [width * 2, Math.ceil(length / width)]
}

export function poseTable(groups, flora) {
  let length = 0
  for (const group of groups.values()) for (const cell of group.cells) length += cell.length
  if (!length) return null
  const [width, height] = layout(length)
  const data = new Float32Array(width * height * 4)
  let cursor = 0
  for (const { cells, size } of groups.values()) for (const cell of cells) {
    cell.first = cursor / 8
    data.set(cell.data, cursor)
    for (let i = 0; i < cell.length; i++, cursor += 8) {
      const scale = cell.data[i * 8 + 3] / size
      data[cursor + 3] = scale
      data[cursor + 4] *= scale
      data[cursor + 5] *= scale
      const style = cell.styles[data[cursor + 7]]
      data[cursor + 7] = style.disk ?? flora?.[style.species]?.fall ?? 0xffffff
    }
  }
  const texture = new DataTexture(data, width, height, RGBAFormat, FloatType)
  texture.needsUpdate = true
  return texture
}

const drawn = new WeakMap()

function releaseBuffers({ target }) {
  drawn.get(target).dispose()
  drawn.delete(target)
  target.removeEventListener('dispose', releaseBuffers)
}

export class InstanceBatch extends Mesh {
  constructor(source, material, cell, size) {
    const shape = new InstancedBufferGeometry()
    shape.attributes = { ...source.attributes }
    shape.index = source.index
    shape.boundingBox = source.boundingBox
    shape.boundingSphere = source.boundingSphere
    const ids = new Uint32Array(cell.length)
    for (let i = 0; i < ids.length; i++) ids[i] = cell.first + i
    shape.setAttribute('placement', new InstancedBufferAttribute(ids, 1))
    super(shape, material)
    this.source = source
    this.size = size
    this.cell = cell
    this.count = cell.length
  }

  onBeforeRender() {
    if (drawn.has(this.source)) return
    drawn.set(this.source, this.geometry)
    this.source.addEventListener('dispose', releaseBuffers)
  }

  get count() { return this.geometry.instanceCount }
  set count(value) { this.geometry.instanceCount = value }

  getMatrixAt(i, matrix) {
    const { first, data } = this.cell
    const k = ((this.geometry.attributes.placement.array[i] & poseMask) - first) * 8
    const h = data[k + 3] / this.size
    const c = h * data[k + 4], s = h * data[k + 5]
    matrix.set(c, 0, s, data[k], 0, h, 0, data[k + 1], -s, 0, c, data[k + 2], 0, 0, 0, 1)
  }

  raycast(ray, hits) {
    InstancedMesh.prototype.raycast.call(this, ray, hits)
  }

  dispose() {
    const shape = this.geometry
    if (drawn.get(this.source) === shape) return
    shape.index = null
    shape.attributes = { placement: shape.attributes.placement }
    shape.dispose()
  }
}
