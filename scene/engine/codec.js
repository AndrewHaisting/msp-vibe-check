const fields = [0, 1, 2, 4, 5, 6, 8, 9, 10, 11]
const header = 36
const magic = 0x3150534d
const aligned = 0x3250534d
const pitch = 1 / 8192

function weld(parts, origin, scale) {
  const limit = parts.reduce((n, { span }) => n + span.vertices, 0)
  const corners = parts.reduce((n, { span }) => n + span.corners, 0)
  if (limit > 65535) throw Error('Page exceeds 16-bit indices')
  const points = new Uint32Array(limit * 3)
  const paint = new Uint8Array(limit * fields.length)
  const index = new Uint16Array(corners), remap = new Uint16Array(limit)
  const ids = new Map()
  let cursor = 0
  for (const { part, span } of parts) {
    for (let j = 0; j < span.vertices; j++) {
      const v = span.start + j, p = v * 3, k = v * 12
      const x = Math.round((part.position[p] - origin[0]) / scale[0])
      const y = Math.round((part.position[p + 1] - origin[1]) / scale[1])
      const z = Math.round((part.position[p + 2] - origin[2]) / scale[2])
      const b = part.bytes
      const key = String.fromCharCode(x, y, z, x >>> 16, y >>> 16, z >>> 16, b[k], b[k + 1], b[k + 2], b[k + 4], b[k + 5], b[k + 6],
        b[k + 8], b[k + 9], b[k + 10], b[k + 11])
      let id = ids.get(key)
      if (id === undefined) {
        id = ids.size
        ids.set(key, id)
        points[id * 3] = x
        points[id * 3 + 1] = y
        points[id * 3 + 2] = z
        for (let i = 0; i < fields.length; i++) paint[id * fields.length + i] = b[k + fields[i]]
      }
      remap[j] = id
    }
    for (let j = span.first; j < span.first + span.corners; j++)
      index[cursor++] = remap[part.index[j] - span.start]
  }
  return { points, paint, index, vertices: ids.size }
}

export function encode(parts, bounds, tiled = false) {
  const origin = bounds.slice(0, 3).map(v => tiled ? Math.floor(v) : v)
  const scale = origin.map((v, k) => tiled ? pitch : (bounds[k + 3] - v) / 65535 || 1)
  if (tiled && origin.some((v, i) => Math.round((bounds[i + 3] - v) / pitch) > 0xffffff))
    throw Error('Tile geometry exceeds coordinate range')
  const { points, paint, index, vertices } = weld(parts, origin, scale)
  const corners = index.length
  const fieldsAt = tiled ? 9 : 6
  const start = header + vertices * (fieldsAt + fields.length)
  const data = new Uint8Array(start + corners * 2)
  new Uint32Array(data.buffer, 0, 3).set([tiled ? aligned : magic, vertices, corners])
  new Float32Array(data.buffer, 12, 6).set([...origin, ...scale])
  for (let k = 0; k < 3; k++) {
    let prev = 0
    for (let v = 0; v < vertices; v++) {
      const q = points[v * 3 + k]
      data[header + k * vertices + v] = q - prev
      data[header + (k + 3) * vertices + v] = (q - prev) >> 8
      if (tiled) data[header + (k + 6) * vertices + v] = (q - prev) >> 16
      prev = q
    }
  }
  for (let i = 0; i < fields.length; i++)
    for (let v = 0; v < vertices; v++)
      data[header + (fieldsAt + i) * vertices + v] = paint[v * fields.length + i]
  let last = 0
  for (let i = 0; i < corners; i++) {
    data[start + i] = index[i] - last
    data[start + corners + i] = (index[i] - last) >> 8
    last = index[i]
  }
  return { data, memory: vertices * 24 + corners * 2 }
}

export function decode(data) {
  if (data.byteLength < header) throw Error('Truncated geometry')
  const [tag, vertices, corners] = new Uint32Array(data.buffer, data.byteOffset, 3)
  const tiled = tag === aligned
  const fieldsAt = tiled ? 9 : 6
  const start = header + vertices * (fieldsAt + fields.length)
  if ((!tiled && tag !== magic) || !vertices || vertices > 65535 || corners % 3 || start + corners * 2 !== data.byteLength)
    throw Error('Invalid geometry')
  const origin = new Float32Array(data.buffer, data.byteOffset + 12, 6)
  const position = new Float32Array(vertices * 3)
  const normal = new Int8Array(vertices * 4)
  const traits = new Uint8Array(vertices * 8)
  const index = new Uint16Array(corners)
  for (let k = 0; k < 3; k++) {
    let q = 0
    const base = header + k * vertices
    for (let v = 0; v < vertices; v++) {
      q += data[base + v] + (data[base + 3 * vertices + v] << 8)
      if (tiled) q += data[base + 6 * vertices + v] << 16
      q &= tiled ? 0xffffff : 65535
      position[v * 3 + k] = origin[k] + q * origin[3 + k]
    }
  }
  for (let i = 0; i < fields.length; i++) {
    const offset = header + (i + fieldsAt) * vertices
    if (i < 3) {
      for (let v = 0; v < vertices; v++) normal[v * 4 + i] = data[offset + v]
    } else {
      const field = fields[i] - 4
      for (let v = 0; v < vertices; v++) traits[v * 8 + field] = data[offset + v]
    }
  }
  let last = 0
  for (let i = 0; i < corners; i++) {
    last = (last + data[start + i] + (data[start + corners + i] << 8)) & 65535
    if (last >= vertices) throw Error('Invalid index')
    index[i] = last
  }
  return { position, normal, traits, index }
}
