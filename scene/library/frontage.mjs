import { BoxGeometry, Color, ExtrudeGeometry, Matrix4, Quaternion, Shape, Vector2, Vector3 } from 'three'

const box = new BoxGeometry()
const attributes = { position: 3, normal: 3, coating: 3, finish: 3, panelAt: 2, panelSize: 2, anchor: 2 }
const face = {
  surface: 'frontage', cast: 'directional', reflect: true, attributes,
  shader: 'scene/library/frontage.js', texture: 'scene/assets/concrete_wall_007_diff.webp',
}
const ornament = { ...face, reflect: false }

export const finishes = { solid: 0, stone: 1, base: 2, pane: 3, carving: 4 }

export function frontage({ make, local }, shape, kind, center, scale, rotation, color) {
  const { position, normal, uv } = shape.attributes
  const p = new Vector3(), n = new Vector3()
  const matrix = new Matrix4().compose(center, rotation, scale)
  matrix.fromArray(new Float32Array(matrix.elements))
  const coating = new Color(color).toArray()
  const shade = kind === finishes.pane ? .038 : kind === finishes.base ? .64 : .89
  const data = new Float32Array(position.count * 18)
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(matrix)
    n.fromBufferAttribute(normal, i)
    const width = Math.abs(n.x) > .9 ? scale.z : scale.x
    const height = Math.abs(n.y) > .9 ? scale.z : scale.y
    n.transformDirection(matrix)
    data.set([...local(p.toArray()), ...n.toArray(), ...coating, 0, shade, kind,
      uv.getX(i) * width, uv.getY(i) * height, width, height, matrix.elements[12], matrix.elements[14]], 18 * i)
  }
  const order = shape.index?.array ?? Array.from({ length: position.count }, (_, i) => i)
  make.geometry(kind === finishes.carving ? ornament : face, data, order)
}

export function wallFrame(builder, x0, z0, angle) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const point = (x, y, z) => new Vector3(x0 + c * x + s * z, y, z0 - s * x + c * z)
  const rotation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), angle)
  function place(shape, mat, x, y, z, color, size = new Vector3(1, 1, 1)) {
    frontage(builder, shape, mat, point(x, y, z), size, rotation, color)
  }
  function block(mat, left, right, low, high, front, back, color) {
    place(box, mat, (left + right) / 2, (low + high) / 2, (front + back) / 2, color,
      new Vector3(right - left, high - low, back - front))
  }
  function footprint(mat, points, bottom, top, color) {
    const plan = new Shape(points.map(([u, d]) => new Vector2(u, -d)))
    const volume = new ExtrudeGeometry(plan, { depth: top - bottom, bevelEnabled: false }).rotateX(-Math.PI / 2)
    place(volume, mat, 0, bottom, 0, color)
  }
  return { point, block, place, footprint }
}

export function facades(builder) {
  const frame = (x, z, angle) => wallFrame(builder, x, z, angle)
  function line([x, z], [u, v]) {
    return { ...frame(x, z, Math.atan2(z - v, u - x)), length: Math.hypot(u - x, v - z) }
  }
  return { line, frame }
}
