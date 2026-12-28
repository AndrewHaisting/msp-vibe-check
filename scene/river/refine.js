import { level } from './course.js'

export function gradeLayers(layers) {
  const bounds = layers[0].bounds.map((q, i) =>
    (i < 2 ? Math.min : Math.max)(...layers.map((l) => l.bounds[i])),
  )
  const bin = n => Math.floor(n / 48)
  const [x0, z0, x1, z1] = bounds.map(bin)
  const stride = x1 - x0 + 1
  const index = (x, z) => x - x0 + (z - z0) * stride
  const cells = new Array(stride * (z1 - z0 + 1))
  for (const layer of layers) {
    const [l, a, r, b] = layer.bounds.map(bin)
    for (let z = a; z <= b; z++)
      for (let x = l; x <= r; x++) (cells[index(x, z)] ??= []).push(layer)
  }
  const inside = (x, z, box) => x >= box[0] && x <= box[2] && z >= box[1] && z <= box[3]
  const empty = []
  const nearby = (x, z) => cells[index(bin(x), bin(z))] ?? empty
  function spacing(x, z) {
    let d = Infinity
    for (const layer of nearby(x, z)) if (inside(x, z, layer.bounds)) d = Math.min(d, layer.spacing(x, z))
    return d
  }
  function height(x, z, y, soil, i) {
    let h = y
    for (const layer of nearby(x, z)) if (inside(x, z, layer.bounds)) h = layer.height(x, z, h, soil, i)
    if (h !== y) soil[i] = h - level(x, z)
    return h
  }
  return { bounds, spacing, height }
}

export function refine(original, soil, triangles, { bounds, spacing, height }) {
  const [left, top, right, bottom] = bounds
  const size = original.length / 3
  const vertices = [],
    samples = [],
    faces = [],
    leaves = []
  const midpoints = new Map()
  const x = (i) => (i < size ? original[i * 3] : vertices[(i - size) * 3])
  const z = (i) => (i < size ? original[i * 3 + 2] : vertices[(i - size) * 3 + 2])
  const inside = (u, v) => u >= left && u <= right && v >= top && v <= bottom
  const edgeKey = (a, b) => Math.min(a, b) * 16777216 + Math.max(a, b)
  function between(a, b) {
    const key = edgeKey(a, b)
    const id = midpoints.get(key)
    if (id !== undefined) return id
    const add = size + vertices.length / 3
    midpoints.set(key, add)
    for (let k = 0; k < 3; k++) {
      const p = a < size ? original[a * 3 + k] : vertices[(a - size) * 3 + k]
      const q = b < size ? original[b * 3 + k] : vertices[(b - size) * 3 + k]
      vertices.push(0.5 * (p + q))
    }
    for (let k = 0; k < 4; k++) {
      const p = a < size ? soil[a * 4 + k] : samples[(a - size) * 4 + k]
      const q = b < size ? soil[b * 4 + k] : samples[(b - size) * 4 + k]
      samples.push(0.5 * (p + q))
    }
    return add
  }
  function edge(a, b) {
    const u = x(a),
      v = z(a),
      w = x(b),
      h = z(b)
    const p = (u + w) * 0.5,
      q = (v + h) * 0.5
    const n = inside(p, q) ? spacing(p, q) : Infinity
    const l = (u - w) ** 2 + (v - h) ** 2
    return l > n * n ? l : -l
  }
  function divide(a, b, c) {
    const i = edge(a, b),
      j = edge(b, c),
      k = edge(c, a)
    if (Math.max(i, j, k) <= 0) return leaves.push(a, b, c)
    const longest = Math.max(Math.abs(i), Math.abs(j), Math.abs(k))
    if (longest === Math.abs(i)) split(a, b, c)
    else if (longest === Math.abs(j)) split(b, c, a)
    else split(c, a, b)
  }
  function split(a, b, c) {
    const center = between(a, b)
    divide(a, center, c)
    divide(center, b, c)
  }
  function join(a, b, c) {
    const m = midpoints.get(edgeKey(a, b))
    if (m === undefined) return false
    conform(a, m, c)
    conform(m, b, c)
    return true
  }
  function conform(a, b, c) {
    if (!join(a, b, c) && !join(b, c, a) && !join(c, a, b)) faces.push(a, b, c)
  }
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i],
      b = triangles[i + 1],
      c = triangles[i + 2]
    if (
      Math.max(x(a), x(b), x(c)) < left ||
      Math.min(x(a), x(b), x(c)) > right ||
      Math.max(z(a), z(b), z(c)) < top ||
      Math.min(z(a), z(b), z(c)) > bottom
    )
      leaves.push(a, b, c)
    else divide(a, b, c)
  }
  for (let i = 0; i < leaves.length; i += 3) conform(leaves[i], leaves[i + 1], leaves[i + 2])
  const xyz = new Float64Array(original.length + vertices.length)
  xyz.set(original)
  xyz.set(vertices, original.length)
  const strata = new Float32Array(soil.length + samples.length)
  strata.set(soil)
  strata.set(samples, soil.length)
  for (let i = 0; i < xyz.length; i += 3) {
    if (inside(xyz[i], xyz[i + 2])) xyz[i + 1] = height(xyz[i], xyz[i + 2], xyz[i + 1], strata, (i / 3) * 4)
  }
  const Index = xyz.length / 3 > 65535 ? Uint32Array : Uint16Array
  return { xyz, strata, index: new Index(faces) }
}
