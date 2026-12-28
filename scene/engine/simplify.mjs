import { MeshoptSimplifier as reducer } from 'three/addons/libs/meshopt_simplifier.module.js'

await reducer.ready

export function simplify(batch, tolerance) {
  const source = batch[0].part
  const finishes = new Map()
  for (const { part, span } of batch) {
    if (part !== source) throw Error('Expected one model')
    const { first, corners, kind } = span
    if (!finishes.has(kind)) finishes.set(kind, [])
    const indices = finishes.get(kind)
    for (let i = first; i < first + corners; i++) indices.push(source.index[i])
  }
  const normals = source.position.map((_, i) => (source.bytes[Math.floor(i / 3) * 12 + i % 3] << 24 >> 24) / 127)
  const result = []
  for (const [kind, indices] of finishes) {
    const [index] = reducer.simplifyWithAttributes(new Uint32Array(indices), source.position, 3,
      normals, 3, [.01, .01, .01], null, Math.min(indices.length, 36), tolerance,
      ['Permissive', 'ErrorAbsolute', 'Sparse', 'RegularizeLight'])
    if (!index.length) return
    const [remap, vertices] = reducer.compactMesh(index)
    const position = new Float32Array(vertices * 3), bytes = new Uint8Array(vertices * 12)
    for (let i = 0; i < remap.length; i++) {
      const dest = remap[i]
      if (dest >= vertices) continue
      position.set(source.position.subarray(i * 3, i * 3 + 3), dest * 3)
      bytes.set(source.bytes.subarray(i * 12, i * 12 + 12), dest * 12)
    }
    const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
    for (let j = 0; j < position.length; j++) {
      const k = j % 3
      bounds[k] = Math.min(bounds[k], position[j])
      bounds[k + 3] = Math.max(bounds[k + 3], position[j])
    }
    const span = { kind, start: 0, first: 0, vertices, corners: index.length, bounds }
    result.push({ part: { position, bytes, index }, span })
  }
  const count = rows => rows.reduce((sum, { span }) => sum + span.corners, 0)
  if (count(result) <= count(batch) / 2) return result
}
