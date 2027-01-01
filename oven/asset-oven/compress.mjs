import { readFile, writeFile } from 'node:fs/promises'
import { MeshoptDecoder as decoder, MeshoptEncoder as encoder } from 'meshoptimizer'

const extension = 'KHR_meshopt_compression'
const textureStep = 1 / 8192
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
const aligned = n => Math.ceil(n / 4) * 4

function unpack(bytes) {
  const end = 20 + bytes.readUInt32LE(12)
  return { gltf: JSON.parse(bytes.toString('utf8', 20, end)), body: bytes.subarray(end + 8) }
}

function pack(gltf, chunks, length) {
  const json = Buffer.from(JSON.stringify(gltf))
  const header = Buffer.alloc(28 + aligned(json.length), 32)
  header.write('glTF')
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(header.length + length, 8)
  header.writeUInt32LE(aligned(json.length), 12)
  header.write('JSON', 16)
  json.copy(header, 20)
  header.writeUInt32LE(length, header.length - 8)
  header.write('BIN\0', header.length - 4)
  return Buffer.concat([header, ...chunks])
}

function reorder(bytes, stride, remap, count) {
  const result = new Uint8Array(count * stride)
  for (let i = 0; i < remap.length; i++) {
    if (remap[i] < count) result.set(bytes.subarray(i * stride, (i + 1) * stride), remap[i] * stride)
  }
  return result
}

function snap(floats, step) {
  for (let i = 0; i < floats.length; i++) floats[i] = Math.round(floats[i] / step) * step
}

function weld(indices, columns, count) {
  const words = columns.map(({ bytes }) => new Uint32Array(bytes.buffer))
  const strides = columns.map(({ stride }) => stride / 4)
  const slots = new Int32Array(2 ** Math.ceil(Math.log2(count * 2))).fill(-1)
  const matches = new Uint32Array(count)
  const same = (a, b) => words.every((column, c) => {
    for (let k = 0; k < strides[c]; k++) if (column[a * strides[c] + k] !== column[b * strides[c] + k]) return false
    return true
  })
  for (let vertex = 0; vertex < count; vertex++) {
    let hash = 0
    for (const [c, column] of words.entries()) {
      for (let k = 0; k < strides[c]; k++) hash = Math.imul(hash ^ column[vertex * strides[c] + k], 0x9e3779b1) ^ (hash >>> 15)
    }
    let slot = (hash ^ (hash >>> 16)) & (slots.length - 1)
    while (slots[slot] >= 0 && !same(slots[slot], vertex)) slot = (slot + 1) & (slots.length - 1)
    if (slots[slot] < 0) slots[slot] = vertex
    matches[vertex] = slots[slot]
  }
  return indices.map(index => matches[index])
}

function roundingBits(floats, step) {
  let largest = 0
  for (const value of floats) largest = Math.max(largest, Math.abs(value))
  return Math.min(24, Math.max(2, Math.ceil(Math.log2(largest / step)) + 2))
}

function range(floats, width) {
  const min = Array(width).fill(Infinity), max = Array(width).fill(-Infinity)
  for (let i = 0; i < floats.length; i++) {
    const k = i % width
    min[k] = Math.min(min[k], floats[i])
    max[k] = Math.max(max[k], floats[i])
  }
  return { min, max }
}

export async function compress(file, pixel) {
  await Promise.all([encoder.ready, decoder.ready])
  const { gltf, body } = unpack(await readFile(file))
  const { accessors, bufferViews } = gltf
  const sources = bufferViews.map(({ byteOffset = 0, byteLength }) => new Uint8Array(body.subarray(byteOffset, byteOffset + byteLength)))
  const packed = new Map()
  const positionStep = 2 ** Math.floor(Math.log2(pixel / 16))

  function encodeVertices(index, step) {
    const accessor = accessors[index]
    const { count, type, componentType, bufferView } = accessor
    const bytes = sources[bufferView]
    const stride = bufferViews[bufferView].byteStride ?? bytes.length / count
    if (componentType !== 5126 || !step) {
      packed.set(bufferView, { bytes: encoder.encodeGltfBuffer(bytes, count, stride, 'ATTRIBUTES', 1), count, stride, mode: 'ATTRIBUTES' })
      return
    }
    const floats = new Float32Array(bytes.buffer)
    const filtered = encoder.encodeFilterExp(floats, count, stride, roundingBits(floats, step), 'SharedComponent')
    const encoded = encoder.encodeGltfBuffer(filtered, count, stride, 'ATTRIBUTES', 1)
    packed.set(bufferView, { bytes: encoded, count, stride, mode: 'ATTRIBUTES', filter: 'EXPONENTIAL' })
    if (!accessor.min) return
    const decoded = new Uint8Array(bytes.length)
    decoder.decodeGltfBuffer(decoded, count, stride, encoded, 'ATTRIBUTES', 'EXPONENTIAL')
    Object.assign(accessor, range(new Float32Array(decoded.buffer), widths[type]))
  }

  function encodeMesh({ indices, attributes }) {
    const { bufferView, count, componentType } = accessors[indices]
    const Typed = componentType === 5123 ? Uint16Array : Uint32Array
    const columns = Object.entries(attributes).map(([key, index]) => {
      const accessor = accessors[index]
      const view = accessor.bufferView
      const step = key === 'POSITION' ? positionStep : key.startsWith('TEXCOORD_') ? textureStep : 0
      if (step && accessor.componentType === 5126) snap(new Float32Array(sources[view].buffer), step)
      return { index, view, step, bytes: sources[view], stride: bufferViews[view].byteStride ?? sources[view].length / accessor.count }
    })
    const order = weld(Uint32Array.from(new Typed(sources[bufferView].buffer)), columns, accessors[attributes.POSITION].count)
    const [remap, unique] = encoder.reorderMesh(order, true, true)
    const triangles = new Uint8Array(Typed.from(order).buffer)
    const stride = Typed.BYTES_PER_ELEMENT
    packed.set(bufferView, { bytes: encoder.encodeGltfBuffer(triangles, count, stride, 'TRIANGLES', 1), count, stride, mode: 'TRIANGLES' })
    for (const { index, view, step, bytes, stride: size } of columns) {
      sources[view] = reorder(bytes, size, remap, unique)
      accessors[index].count = unique
      encodeVertices(index, step)
    }
  }

  for (const primitive of gltf.meshes.flatMap(mesh => mesh.primitives)) encodeMesh(primitive)
  for (const node of gltf.nodes) {
    const instances = node.extensions?.EXT_mesh_gpu_instancing?.attributes ?? {}
    for (const [key, index] of Object.entries(instances)) encodeVertices(index, key === 'TRANSLATION' ? positionStep : 0)
  }

  const chunks = []
  let length = 0, expanded = 0
  function append(bytes) {
    const offset = length
    chunks.push(bytes, Buffer.alloc(aligned(bytes.length) - bytes.length))
    length += aligned(bytes.length)
    return offset
  }
  for (const [index, view] of bufferViews.entries()) {
    const item = packed.get(index)
    if (!item) {
      view.byteOffset = append(sources[index])
      continue
    }
    const { bytes, count, stride, mode, filter } = item
    view.buffer = 1
    view.byteOffset = expanded
    view.byteLength = count * stride
    expanded += aligned(view.byteLength)
    view.extensions = { [extension]: { buffer: 0, byteOffset: append(bytes), byteLength: bytes.length, byteStride: stride, count, mode, ...(filter && { filter }) } }
  }
  gltf.buffers = [{ byteLength: length }, { byteLength: expanded, extensions: { [extension]: { fallback: true } } }]
  gltf.extensionsUsed = [...gltf.extensionsUsed ?? [], extension]
  gltf.extensionsRequired = [...gltf.extensionsRequired ?? [], extension]
  const result = pack(gltf, chunks, length)
  await writeFile(file, result)
  return result.length
}
