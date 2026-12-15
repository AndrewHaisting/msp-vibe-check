import * as T from 'three'

// One repeat of the wrought iron infill. Roll flat strips through the
// scrolls in the YZ plane. Keeping the return faces means a glancing view
// along the rail sees the edge and the space between each pair of strips.
export function scrollwork(detail) {
  const positions = [],
    normals = [],
    index = []
  function strap(path, mirror, width, depth, x = 0) {
    const p = path.getPoints(detail)
    function face(a, b, na, nb) {
      const base = positions.length / 3
      for (let i = 0; i < p.length; i++) {
        const v = p[i]
        const t = p[Math.min(p.length - 1, i + 1)]
          .clone()
          .sub(p[Math.max(0, i - 1)])
          .normalize()
        for (const [corner, n] of [
          [a, na],
          [b, nb],
        ]) {
          const [side, out] = corner
          positions.push(
            x + out * depth * 0.5,
            v.y + t.x * side * width * 0.5,
            mirror * (v.x - t.y * side * width * 0.5),
          )
          normals.push(n[1], t.x * n[0], -mirror * t.y * n[0])
        }
        if (i) {
          const j = base + i * 2
          if (mirror < 0) index.push(j - 2, j - 1, j, j - 1, j + 1, j)
          else index.push(j - 2, j, j - 1, j - 1, j, j + 1)
        }
      }
    }
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]
    // Four flat sides, with a little rolled highlight along each edge.
    for (let k = 0; k < 4; k++) {
      const a = corners[k],
        b = corners[(k + 1) % 4]
      const n = (t) => [(a[0] + b[0]) * 0.5 + t[0] * 0.12, (a[1] + b[1]) * 0.5 + t[1] * 0.12]
      face(a, b, n(a), n(b))
    }
  }
  for (const side of [-1, 1]) {
    const arch = new T.Path()
    arch.moveTo(-0.494, 0)
    arch.bezierCurveTo(-0.494, 0.47, -0.33, 0.95, 0.499, 1)
    strap(arch, side, 0.012, 0.046, side * 0.018)
    const spear = new T.Path()
    spear.moveTo(-0.5, 0)
    spear.bezierCurveTo(-0.5, 0.48, -0.35, 0.65, -0.34, 0.744)
    spear.bezierCurveTo(-0.34, 0.777, -0.5, 0.8, -0.5, 1)
    strap(spear, side, 0.022, 0.056)
    // Lower outward curl.
    const foot = new T.Path()
    foot.moveTo(-0.484, 0.018)
    foot.bezierCurveTo(-0.484, 0.318, -0.01, 0.32, -0.01, 0.116)
    foot.bezierCurveTo(-0.01, -0.031, -0.385, -0.036, -0.387, 0.107)
    foot.bezierCurveTo(-0.38, 0.231, -0.112, 0.229, -0.144, 0.106)
    foot.bezierCurveTo(-0.16, 0.076, -0.226, 0.064, -0.248, 0.1)
    strap(foot, side, 0.019, 0.052)
    // Each half of the heart grows out of the bottom shoe.
    const heart = new T.Path()
    heart.moveTo(-0.012, 0.003)
    heart.bezierCurveTo(-0.012, 0.36, -0.256, 0.371, -0.256, 0.54)
    heart.bezierCurveTo(-0.256, 0.688, 0, 0.69, 0, 0.533)
    heart.bezierCurveTo(0, 0.413, -0.211, 0.433, -0.191, 0.549)
    heart.bezierCurveTo(-0.179, 0.617, -0.04, 0.576, -0.114, 0.532)
    strap(heart, side, 0.018, 0.056)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shape.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  shape.setIndex(index)
  return shape
}
