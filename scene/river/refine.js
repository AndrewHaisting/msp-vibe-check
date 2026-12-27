export function refine(original, soil, triangles, { bounds, spacing, height }) {
  const [left, top, right, bottom] = bounds
  const size = original.length / 3
  const vertices = [],
    samples = [],
    faces = []
  const midpoints = new Map()
  const x = (i) => (i < size ? original[i * 3] : vertices[(i - size) * 3])
  const z = (i) => (i < size ? original[i * 3 + 2] : vertices[(i - size) * 3 + 2])
  const inside = (u, v) => u >= left && u <= right && v >= top && v <= bottom
  function between(a, b) {
    const key = Math.min(a, b) * 16777216 + Math.max(a, b)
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
    if (!inside(p, q)) return 0
    const n = spacing(p, q)
    const l = (u - w) ** 2 + (v - h) ** 2
    return l > n * n ? l : 0
  }
  function divide(a, b, c) {
    const i = edge(a, b),
      j = edge(b, c),
      k = edge(c, a)
    if (!i && !j && !k) return faces.push(a, b, c)
    if (i >= j && i >= k) split(a, b, c)
    else if (j >= k) split(b, c, a)
    else split(c, a, b)
  }
  function split(a, b, c) {
    const center = between(a, b)
    divide(a, center, c)
    divide(center, b, c)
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
      faces.push(a, b, c)
    else divide(a, b, c)
  }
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
