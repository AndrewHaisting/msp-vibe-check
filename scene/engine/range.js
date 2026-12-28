import * as T from 'three'

export function readDistant(page, bytes) {
  if (bytes.length < 6 || bytes.length % 2 || bytes.byteOffset % 2) throw Error('Truncated distant page')
  const length = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true)
  let offset = 4 + length + length % 2
  if (offset > bytes.length) throw Error('Invalid distant table')
  const ranges = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + length)))
  const { vertices, triangles } = page
  if (!Number.isInteger(vertices) || !Number.isInteger(triangles) || vertices <= 0 || triangles <= 0 ||
      bytes.length - offset !== vertices * 10 + triangles * 6) throw Error('Invalid distant page length')
  const position = new Float32Array(vertices * 3), tint = new Uint8Array(vertices * 4)
  const index = vertices > 65535 ? new Uint32Array(triangles * 3) : new Uint16Array(triangles * 3)
  let start = 0, cursor = 0
  for (const row of ranges) {
    const { size, count, left, top } = row
    if (!Number.isInteger(size) || !Number.isInteger(count) || size < 1 || size > 65535 || count < 3 || count % 3 ||
        start + size > vertices || cursor + count > index.length || row.sources?.length !== row.ends?.length ||
        row.ends?.at(-1) !== count / 3 || !Number.isFinite(left) || !Number.isFinite(top))
      throw Error('Invalid distant range')
    const words = new Int16Array(bytes.buffer, bytes.byteOffset + offset, size * 5 + count)
    for (let i = 0; i < size; i++) {
      position[3 * (start + i)] = left + words[i] / 32
      position[3 * (start + i) + 1] = words[size + i] / 32
      position[3 * (start + i) + 2] = top + words[2 * size + i] / 32
      for (let k = 0; k < 4; k++) tint[4 * (start + i) + k] = bytes[offset + (6 + k) * size + i]
    }
    let prev = 0
    row.first = cursor / 3
    row.start = start
    for (let i = 0; i < count; i++) {
      prev = (prev + words[size * 5 + i]) & 65535
      if (prev >= size) throw Error('Invalid distant triangle')
      index[cursor++] = start + prev
    }
    start += size
    offset += size * 10 + count * 2
  }
  if (offset !== bytes.length || cursor !== index.length || start !== vertices) throw Error('Invalid distant page length')
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.BufferAttribute(position, 3))
  shape.setAttribute('pigment', new T.BufferAttribute(tint, 4, true))
  shape.setAttribute('exposure', new T.BufferAttribute(new Uint8Array(vertices), 1, true).setUsage(T.DynamicDrawUsage))
  shape.setIndex(new T.BufferAttribute(index, 1))
  shape.boundingBox = new T.Box3(new T.Vector3().fromArray(page.bounds), new T.Vector3().fromArray(page.bounds, 3))
  shape.boundingSphere = shape.boundingBox.getBoundingSphere(new T.Sphere())
  shape.userData.ranges = ranges
  return shape
}
