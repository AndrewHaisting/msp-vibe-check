import { BufferGeometry, Float32BufferAttribute } from 'three'

const sheet = { position: 3, normal: 3, uv: 2 }
const steel = {
  surface: 'folded', reflect: true, cast: true, attributes: { ...sheet, gain: 1 },
  shader: 'scene/library/stainless.js', texture: 'scene/library/stainless.glsl', distant: [182, 180, 175, 0],
}
const glass = {
  surface: 'curtain', reflect: true, cast: false, attributes: sheet,
  shader: 'scene/library/curtain.js', texture: 'Reflected sky',
}

function clad(make, layout, positions, index, uv, gain, x = 0, z = 0) {
  const surface = new BufferGeometry()
  surface.setAttribute('position', new Float32BufferAttribute(positions, 3))
  surface.setIndex(index)
  surface.computeVertexNormals()
  const { position, normal } = surface.attributes
  const stride = gain ? 9 : 8
  const vertices = new Float32Array(position.count * stride)
  for (let i = 0; i < position.count; i++) {
    const at = i * stride
    vertices[at] = position.getX(i) - x
    vertices[at + 1] = position.getY(i)
    vertices[at + 2] = position.getZ(i) - z
    vertices[at + 3] = normal.getX(i)
    vertices[at + 4] = normal.getY(i)
    vertices[at + 5] = normal.getZ(i)
    vertices[at + 6] = uv[i * 2]
    vertices[at + 7] = uv[i * 2 + 1]
    if (gain) vertices[at + 8] = gain[i]
  }
  make.geometry(layout, vertices, index)
}

const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export function stainless(make) {
  function surface(across, high, at, light = 1) {
    const positions = [], coordinates = [], gain = [], triangles = []
    const middle = Math.floor(high / 2),
      acrossMid = Math.floor(across / 2)
    const w = [0],
      h = [0]
    const points = Array.from({ length: high + 1 }, (_, j) =>
      Array.from({ length: across + 1 }, (_, i) => at(i / across, j / high)),
    )
    for (let i = 1; i <= across; i++) w.push(w[i - 1] + length(points[middle][i - 1], points[middle][i]))
    for (let j = 1; j <= high; j++) h.push(h[j - 1] + length(points[j - 1][acrossMid], points[j][acrossMid]))
    for (let j = 0; j <= high; j++)
      for (let i = 0; i <= across; i++) {
        positions.push(...points[j][i])
        coordinates.push(w[i], h[j])
        gain.push(light)
        if (!i || !j) continue
        const last = j * (across + 1) + i
        const upper = last - across - 1
        triangles.push(upper - 1, upper, last - 1, last - 1, upper, last)
      }
    clad(make, steel, positions, triangles, coordinates, gain)
  }
  function panel(a, b, c, d, light = 1) {
    surface(1, 1, (u, v) => (v ? (u ? c : d) : u ? b : a), light)
  }
  function wall([x, z], [u, v], low, high, light = 1) {
    panel([x, low, z], [u, low, v], [u, high, v], [x, high, z], light)
  }
  return { surface, panel, wall }
}

export function curtain(make, x, z) {
  function pane(a, b, low, high, k) {
    const verts = [], uvs = []
    verts.push(a[0], low, a[1], b[0], low, b[1], b[0], high, b[1], a[0], high, a[1])
    uvs.push(k, low, k + 1, low, k + 1, high, k, high)
    clad(make, glass, verts, [0, 1, 2, 0, 2, 3], uvs, null, x, z)
  }
  return { pane }
}
