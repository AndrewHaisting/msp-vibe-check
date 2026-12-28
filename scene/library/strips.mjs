import * as T from 'three'

export function strips() {
  const positions = [], uv = [], margins = [], indices = []
  const patches = [], smooth = []
  function vertex([x, y, z, u, v, left = 1, right = 1, nx, ny, nz]) {
    if (nx !== undefined) smooth.push(positions.length / 3, nx, ny, nz)
    positions.push(x, y, z)
    uv.push(u, v)
    margins.push(left, right)
  }
  function add(rows, cut) {
    if (cut) {
      const along = new T.Vector3(), across = new T.Vector3(), temp = new T.Vector3()
      rows.forEach((row, j) => {
        const a = rows[Math.max(0, j - 1)], b = rows[Math.min(j + 1, rows.length - 1)]
        row.forEach((point, i) => {
          along.fromArray(b[i]).sub(temp.fromArray(a[i]))
          across.fromArray(row[Math.min(i + 1, row.length - 1)])
            .sub(temp.fromArray(row[Math.max(0, i - 1)]))
          across.cross(along).normalize()
          if (across.y <= 0) across.set(0, 1, 0)
          point.push(across.x, across.y, across.z)
        })
      })
    }
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j], previous = rows[j - 1]
      for (let n = 0; n < row.length; n++) {
        const i = positions.length / 3
        vertex(row[n])
        if (!previous || !n) continue
        if (cut?.(previous[n - 1], previous[n], row[n], row[n - 1])) continue
        const k = i - row.length
        indices.push(k - 1, k, i, k - 1, i, i - 1)
      }
    }
  }
  function geometry() {
    for (const polygon of patches) {
      const base = positions.length / 3
      for (const point of polygon) vertex(point)
      for (let i = 2; i < polygon.length; ++i) indices.push(base, base + i - 1, base + i)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setAttribute('margin', new T.Float32BufferAttribute(margins, 2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const normal = geometry.attributes.normal
    for (let i = 0; i < smooth.length; i += 4)
      normal.setXYZ(smooth[i], smooth[i + 1], smooth[i + 2], smooth[i + 3])
    return geometry
  }
  return { add, patch: polygon => patches.push(polygon), geometry }
}

export function stations(a, b, step, line, breaks = []) {
  const count = Math.ceil((b - a) / step)
  let s = 0, px = a, pz = line(a)
  const xs = Array.from({ length: count + 1 }, (_, i) => T.MathUtils.lerp(a, b, i / count))
  xs.push(...breaks)
  return xs.sort((u, v) => u - v).map(x => {
    const z = line(x)
    s += Math.hypot(x - px, z - pz)
    px = x
    pz = z
    return { x, z, s }
  })
}

const attributes = { position: 3, normal: 3, uv: 2, margin: 2 }

export function pavingStrips({ make, local }, surface, options = {}) {
  const paths = strips()
  function finish() {
    const shape = paths.geometry()
    const { position, normal, uv, margin } = shape.attributes
    const vertices = new Float32Array(position.count * 10)
    const [ox, , oz] = local([0, 0, 0])
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = local([position.getX(i), position.getY(i), position.getZ(i)])
      const [nx, ny, nz] = local([normal.getX(i), normal.getY(i), normal.getZ(i)])
      vertices.set([x, y, z, nx - ox, ny, nz - oz,
        uv.getX(i), uv.getY(i), margin.getX(i), margin.getY(i)], i * 10)
    }
    make.geometry({
      surface, attributes, cast: false, drape: true, range: 2800, reflect: false,
      shader: 'scene/library/pavement.js', texture: 'scene/assets/concrete_wall_007_diff.webp', ...options,
    }, vertices, shape.index.array)
  }
  return { add: paths.add, patch: paths.patch, finish }
}
