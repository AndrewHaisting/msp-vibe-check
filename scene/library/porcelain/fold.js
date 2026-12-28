import * as T from 'three'

export function foldedProfile({ tilt, centerY, folds }) {
  const tau = 2 * Math.PI
  const c = Math.cos(tilt),
    s = Math.sin(tilt)
  function plate(x, y) {
    return [x * c - y * s, centerY + y * c + x * s]
  }
  function cap(angle, band = 1) {
    const x = Math.sin(angle),
      y = Math.cos(angle)
    const up = T.MathUtils.smoothstep(y, -0.25, 0.25)
    const lerp = T.MathUtils.lerp
    const a = lerp(6.18 + 0.75 * band, 6.67 + 0.77 * band, up)
    const b = lerp(5.06 + 0.35 * band, 5.39 + 0.23 * band, up)
    const curve = lerp(0.102 + 0.045 * band, 0.092 + 0.019 * band, up)
    return [a * x, b * y * (1 - curve * x * x)]
  }

  function flutedEdge(a, band) {
    const t = 2 * a - 1
    const angle = t * (1.66 - 0.177 * t * t)
    const [x, y] = cap(Math.PI - angle, 0.72)
    const roll = Math.cos(a * folds * tau)
    const lip = (0.5 - 0.5 * roll) ** 0.84
    const flare = t * (1.77 - 0.406 * t * t)
    const endX = (7.96 - 0.235 * lip) * Math.sin(flare)
    const endY = -(8.94 - 0.517 * lip) * Math.cos(t * (1.53 - 0.16 * t * t))
    const z =
      -0.097 + band * (-0.054 + 0.045 * roll + 0.009 * Math.cos(2 * a * folds * tau)) - 0.055 * band ** 12
    return [...plate(T.MathUtils.lerp(x, endX, band), T.MathUtils.lerp(y, endY, band)), z]
  }
  return { plate, cap, flutedEdge }
}

export function foldedSheet(form) {
  const { flutedEdge } = foldedProfile(form)
  const { folds } = form
  const positions = [],
    uvs = [],
    colors = [],
    indices = []
  const cols = folds * 32,
    rows = 14
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const a = i / cols,
        band = j / rows
      positions.push(...flutedEdge(a, band))
      uvs.push(a * folds, 1 - band)
      const shade = (0.46 + 0.54 * Math.abs(2 * a - 1) ** 1.55) * (0.77 + 0.23 * band)
      colors.push(shade, shade, shade)
      if (i && j) {
        const b = j * (cols + 1) + i
        indices.push(b - cols - 2, b - 1, b - cols - 1, b - 1, b, b - cols - 1)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
