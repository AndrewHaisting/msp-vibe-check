import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { arrange, writeIndices } from './arrays.js'

function encode(shape, packets) {
  const { position } = shape.attributes
  if (!position || position.itemSize !== 3 || !position.count) throw Error('Expected model positions')
  const count = position.count
  const columns = Object.entries(shape.attributes)
  const stride = columns.reduce((size, [, a]) => size + a.itemSize, 0)
  const data = new Float32Array(count * stride), attributes = {}
  let offset = 0
  for (const [name, attr] of columns) {
    if (attr.count !== count || attr.itemSize > 4 || attr.isInstancedBufferAttribute)
      throw Error('Invalid model column ' + name)
    attributes[name] = attr.itemSize
    for (let i = 0; i < count; i++) for (let j = 0; j < attr.itemSize; j++)
      data[i * stride + offset + j] = attr.getComponent(i, j)
    offset += attr.itemSize
  }
  const index = shape.index?.array
  const corners = index?.length ?? count
  if (corners % 3 || !data.every(Number.isFinite) || index?.some(i => i >= count))
    throw Error('Invalid model faces')
  const width = !index ? 0 : count > 65535 ? 4 : 2
  const bytes = new Uint8Array(data.byteLength + width * corners)
  arrange(bytes, data, 0, data.length, stride, false)
  if (width === 2) writeIndices(bytes, data.byteLength, index)
  if (width === 4) arrange(bytes.subarray(data.byteLength), Uint32Array.from(index), 0, corners, 1, false)
  const packed = gzipSync(bytes)
  const metadata = { type: 'pattern', attributes, count, stride, width, triangles: corners / 3 }
  const hash = createHash('sha256').update(JSON.stringify(metadata)).update(packed).digest('hex')
  const name = hash.slice(0, 16) + '-pattern.bin'
  packets.set(name, packed)
  shape.computeBoundingBox()
  const { min, max } = shape.boundingBox
  const pattern = { ...metadata, url: './' + name, memory: bytes.length, bytes: packed.length }
  return { instance: 'pattern', pattern, faces: pattern.triangles, modelBytes: 0, unit: [...min, ...max] }
}

export function patterns() {
  const shapes = new WeakMap(), packets = new Map()
  function model(shape) {
    if (!shapes.has(shape)) shapes.set(shape, encode(shape, packets))
    return shapes.get(shape)
  }
  return { model, packets }
}
