import * as T from 'three'

export const rangeLimit = 128
export const distanceScales = [500, 256, 128, 64, 32]

export function readDistant(page, bytes) {
  if (bytes.length < 6 || bytes.length % 2 || bytes.byteOffset % 2) throw Error('Truncated distant page')
  const length = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true)
  let offset = 4 + length + length % 2
  if (offset > bytes.length) throw Error('Invalid distant table')
  const ranges = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + length)))
  if (!ranges.length || ranges.length > rangeLimit) throw Error('Invalid distant group count')
  const { vertices, triangles } = page
  const groups = new Uint8Array(vertices)
  if (!Number.isInteger(vertices) || !Number.isInteger(triangles) || vertices <= 0 || triangles <= 0 ||
      bytes.length - offset !== vertices * 10 + triangles * 6) throw Error('Invalid distant page length')
  const position = new Float32Array(vertices * 3), tint = new Uint8Array(vertices * 4)
  const index = vertices > 65535 ? new Uint32Array(triangles * 3) : new Uint16Array(triangles * 3)
  let start = 0, cursor = 0
  for (const [group, row] of ranges.entries()) {
    const { size, count, left, top, scale = 32 } = row
    if (!distanceScales.includes(scale) ||
        !Number.isInteger(size) || !Number.isInteger(count) || size < 1 || size > 65535 || count < 3 || count % 3 ||
        start + size > vertices || cursor + count > index.length || row.sources?.length !== row.ends?.length ||
        row.ends?.at(-1) !== count / 3 || !Number.isFinite(left) || !Number.isFinite(top))
      throw Error('Invalid distant range')
    const words = new Int16Array(bytes.buffer, bytes.byteOffset + offset, size * 5 + count)
    for (let i = 0; i < size; i++) {
      position[3 * (start + i)] = left + words[i] / scale
      position[3 * (start + i) + 1] = words[size + i] / scale
      position[3 * (start + i) + 2] = top + words[2 * size + i] / scale
      for (let k = 0; k < 4; k++) tint[4 * (start + i) + k] = bytes[offset + (6 + k) * size + i]
    }
    let prev = 0
    row.first = cursor / 3
    row.start = start
    row.group = group
    groups.fill(group, start, start + size)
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
  shape.setAttribute('groupIndex', new T.BufferAttribute(groups, 1))
  shape.userData.exposure = new Float32Array(rangeLimit * 2)
  shape.setIndex(new T.BufferAttribute(index, 1))
  shape.boundingBox = new T.Box3(new T.Vector3().fromArray(page.bounds), new T.Vector3().fromArray(page.bounds, 3))
  shape.boundingSphere = shape.boundingBox.getBoundingSphere(new T.Sphere())
  shape.userData.ranges = ranges
  return shape
}

export function exposeRanges(shape, active, covered, coverage, amount) {
  const exposure = shape.userData.exposure
  let visible = false
  for (const row of shape.userData.ranges) {
    const limit = coverage.get(row.site) ?? 1
    const upper = Math.min(limit, amount)
    if (coverage.has(row.site)) covered.set(row.site, Math.max(upper, covered.get(row.site) ?? 0))
    const piece = active.get(row.key)?.pieces?.find(p => p.part.id === row.site)
    const low = Math.round(255 * (piece?.block?.opacity ?? 0))
    const high = Math.round(255 * upper)
    if (high > low) visible = true
    if (low === row.low && high === row.high) continue
    row.low = low
    row.high = high
    row.exposure = high > low
    exposure[row.group * 2] = low / 255
    exposure[row.group * 2 + 1] = high / 255
  }
  return visible
}
