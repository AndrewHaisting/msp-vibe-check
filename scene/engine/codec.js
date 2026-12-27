const fields = [0, 1, 2, 4, 5, 6, 8, 9, 10, 11]
const header = 36
const magic = 0x3150534d

export function encode(parts, bounds) {
  const vertices = parts.reduce((n, { span }) => n + span.vertices, 0)
  const corners = parts.reduce((n, { span }) => n + span.corners, 0)
  if (vertices > 65535) throw Error('Page exceeds 16-bit indices')
  const data = new Uint8Array(header + vertices * 16 + corners * 2)
  const origin = bounds.slice(0, 3)
  const scale = origin.map((v, k) => (bounds[k + 3] - v) / 65535 || 1)
  new Uint32Array(data.buffer, 0, 3).set([magic, vertices, corners])
  new Float32Array(data.buffer, 12, 6).set([...origin, ...scale])
  let vertex = 0, index = 0, last = 0
  const prev = [0, 0, 0]
  const start = header + vertices * 16
  for (const { part, span } of parts) {
    const base = vertex - span.start
    for (let v = span.start; v < span.start + span.vertices; v++, vertex++) {
      for (let k = 0; k < 3; k++) {
        const q = Math.round((part.position[v * 3 + k] - origin[k]) / scale[k])
        const delta = q - prev[k]
        data[header + k * vertices + vertex] = delta
        data[header + (k + 3) * vertices + vertex] = delta >> 8
        prev[k] = q
      }
      for (let i = 0; i < fields.length; i++)
        data[header + (6 + i) * vertices + vertex] = part.bytes[v * 12 + fields[i]]
    }
    for (let i = span.first; i < span.first + span.corners; i++, index++) {
      const q = part.index[i] + base
      data[start + index] = q - last
      data[start + corners + index] = (q - last) >> 8
      last = q
    }
  }
  return data
}

export function decode(data) {
  if (data.byteLength < header) throw Error('Truncated geometry')
  const [tag, vertices, corners] = new Uint32Array(data.buffer, data.byteOffset, 3)
  const start = header + vertices * 16
  if (tag !== magic || !vertices || vertices > 65535 || corners % 3 || start + corners * 2 !== data.byteLength)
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
      q = (q + data[base + v] + (data[base + 3 * vertices + v] << 8)) & 65535
      position[v * 3 + k] = origin[k] + q * origin[3 + k]
    }
  }
  for (let i = 0; i < fields.length; i++) {
    const offset = header + (i + 6) * vertices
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
