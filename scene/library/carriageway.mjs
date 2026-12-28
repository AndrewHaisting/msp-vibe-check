import { BufferGeometry, Float32BufferAttribute, Color } from 'three'

const paving = {
  surface: 'avenue', attributes: { position: 3, normal: 3, color: 3, uv: 2, lateral: 1 },
  drape: true, cast: false, reflect: true, range: 2800,
  shader: 'scene/library/avenue.js', texture: 'scene/assets/concrete_wall_007_diff.webp',
}

export function carriageway({ make, local }, lamps = []) {
  const projection = lamps.length && { row: 0, data: lamps.flatMap(([x, , z]) => [x, z]) }
  const layout = projection ? { ...paving, projection } : paving
  const [ox, , oz] = local([0, 0, 0])
  return function pave(path, indices, tint) {
    const color = new Color(tint).toArray()
    const shape = new BufferGeometry()
    shape.setAttribute('position', new Float32BufferAttribute(path.flatMap(([x, y, z]) => [x, y, z]), 3))
    shape.setIndex(indices)
    shape.computeVertexNormals()
    const { position, normal } = shape.attributes
    const vertices = new Float32Array(position.count * 12)
    for (const [i, [x, , z, offset]] of path.entries()) {
      const p = local([position.getX(i), position.getY(i), position.getZ(i)])
      const [nx, ny, nz] = local([normal.getX(i), normal.getY(i), normal.getZ(i)])
      vertices.set([...p, nx - ox, ny, nz - oz, ...color, x * .179, z * .179, offset], i * 12)
    }
    make.geometry(layout, vertices, indices)
  }
}
