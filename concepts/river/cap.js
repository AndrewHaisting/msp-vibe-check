import * as T from 'three'
import { mesh, canvasMap } from './model.js'
import { signFinish } from './enamel.js'

const tau = 2 * Math.PI
const centerY = 1.62
const cap = (angle, scale = 1) => {
  const x = Math.sin(angle),
    y = Math.cos(angle)
  // Slight ogee to the silhouette. The cap is seen in perspective in the mark.
  return [7.2 * x * scale, centerY + 5.49 * y * (1 - 0.13 * x * x) * scale]
}
export function rim(scale = 1) {
  return Array.from({ length: 161 }, (_, i) => cap((i * tau) / 160, scale))
}

function flutedEdge(a, band) {
  const angle = (a - 0.5) * 2.78
  const t = a * 11,
    az = t * tau,
    fold = Math.cos(az)
  const [x, y] = cap(Math.PI - angle, 0.966)
  const r = 7.11 + 0.12 * fold
  const endX = r * Math.sin(angle)
  const endY = centerY - (8.66 + 0.31 * fold) * Math.cos(angle) ** 0.91
  return [
    T.MathUtils.lerp(x, endX, band),
    T.MathUtils.lerp(y, endY, band),
    -0.094 - 0.115 * band + band * (0.11 * fold + 0.021 * Math.cos(2 * az)),
  ]
}

// The lower skirt is a shallow corrugated return. Pieces are shaded in strips of
// porcelain grey like the actual graphic, with a black rolled edge at the fold.
export function skirt(parent, light, ink) {
  const positions = [],
    colors = [],
    indices = []
  const paint = [0x302e2a, 0x4c4945, 0x807c74, 0xaba99f, 0xe6e1d1, 0xfffae6].map((c) => new T.Color(c))
  const cols = 11 * 42,
    rows = 26
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const band = j / rows,
        a = i / cols
      const [x, y, z] = flutedEdge(a, band)
      const d = Math.abs(((a * 11) % 1) - 0.5) * 2
      const h = (band - 0.4) * 3.85
      let tone = d * d + h * h * 0.42 < 0.37 ? 4 : d < 0.58 ? 1 : d < 0.73 ? 2 : 3
      if (d * d + h * h * 0.42 < 0.19) tone = 5
      if (band > 0.74 + 0.18 * (d / 0.56) ** 2) tone = 3
      if (band > 0.783 + 0.18 * (d / 0.56) ** 2) tone = 4
      if (d > 0.68 && d < 0.84 && band > 0.2) tone = 5
      if (d > 0.84 && band > 0.35) tone = 2
      if (band < 0.195) tone = 2
      if (band < 0.09 || j === rows || d > 0.965) tone = 0
      positions.push(x, y, z)
      const shade = (0.81 + 0.18 * Math.cos(a * 29)) * (0.7 + 0.3 * band)
      colors.push(...paint[tone].clone().multiplyScalar(shade).toArray())
      if (i && j) {
        const b = j * (cols + 1) + i
        indices.push(b - cols - 2, b - 1, b - cols - 1, b - 1, b, b - cols - 1)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const skirt = signFinish(0xffffff, {
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.16,
    side: T.DoubleSide,
  })
  mesh(parent, geo, skirt)
  const hem = Array.from({ length: 261 }, (_, i) => flutedEdge(i / 260, 1))
  light.path(hem, ink, 0.045)
  light.path(
    hem.map(([x, y, z]) => [x, y + 0.075, z + 0.09]),
    light.cream,
    0.033,
  )
  // Double hairpin bends on each bay, interrupted by an enamel shadow.
  for (let i = 0; i < 11; i++) {
    const line = (u, v) => {
      const [x, y, z] = flutedEdge((i + u) / 11, v)
      return [x, y, z + 0.108]
    }
    const curve = (fn) => Array.from({ length: 25 }, (_, k) => fn(k / 24))
    const left = curve((t) => line(0.15 + 0.15 * t, 0.955 - 0.74 * t))
    const right = curve((t) => line(0.7 + 0.15 * t, 0.215 + 0.74 * t))
    const bowl = curve((t) => line(0.3 + 0.4 * t, 0.215 + 0.35 * Math.sqrt(Math.sin(t * Math.PI))))
    const arc = curve((t) => line(0.15 + 0.7 * t, 0.95 - 0.33 * Math.sin(t * Math.PI) ** 0.7))
    light.path([...left, ...bowl, ...right], light.cream, 0.028)
    light.path(arc, light.cream, 0.029)
  }
  return (n) => skirt.emissive.set(n ? 0x36250d : 0)
}

// Porcelain-enamel panels. Work in metres so bolt lines, hairline gaps,
// rain streaks and slight panel-to-panel color differences align at any zoom.
function enamel(width, height) {
  let state = 669
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  return canvasMap(2048, 1024, (c) => {
    c.scale(2048 / width, 1024 / height)
    c.fillStyle = '#fff5e2'
    c.fillRect(0, 0, width, height)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 8; j++) {
        const x = (i * width) / 6,
          y = (j * height) / 8,
          w = width / 6,
          h = height / 8
        const wash = c.createLinearGradient(x, y, x + 0.07, y + h)
        wash.addColorStop(0, 'rgba(76,38,29,.27)')
        wash.addColorStop(0.12, 'rgba(76,38,29,' + random() * 0.12 + ')')
        wash.addColorStop(0.8, 'rgba(76,38,29,' + random() * 0.08 + ')')
        wash.addColorStop(1, 'rgba(76,38,29,.16)')
        c.fillStyle = wash
        c.fillRect(x, y, w, h)
        c.fillStyle = '#230f0aba'
        c.fillRect(x, y, w, 0.016)
        c.fillRect(x, y, 0.023, h)
        c.fillStyle = '#fff6ba85'
        c.fillRect(x + 0.028, y, 0.011, h)
        c.fillRect(x, y + 0.022, w, 0.014)
        for (const offset of [0.05, w - 0.05]) {
          const bolt = x + offset
          const fall = c.createLinearGradient(bolt, y, bolt, y + 0.07 + random() * 0.46)
          fall.addColorStop(0, '#401702a1')
          fall.addColorStop(1, '#40170200')
          c.fillStyle = fall
          c.fillRect(bolt - 0.018, y, 0.037, 0.58)
          c.fillStyle = '#503725'
          c.fillRect(bolt - 0.015, y + 0.046, 0.035, 0.032)
        }
      }
    for (let i = 0; i < 19200; i++) {
      const x = random() * width,
        y = random() * height
      c.fillStyle = i % 2 ? '#33140921' : '#ffedc85c'
      c.fillRect(x, y, 0.004 + random() * 0.026, 0.006 + random() ** 6 * 0.095)
    }
  })
}

export function panel(parent, points, z, depth, color, stock = false) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.012,
    bevelThickness: 0.012,
  })
  const finish = signFinish(color, { metalness: 0.13, roughness: 0.44 })
  if (stock) {
    const position = geo.getAttribute('position'),
      uv = geo.getAttribute('uv')
    const w = 18.55,
      h = 9.75
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.5 + position.getX(i) / w, 0.5 + position.getY(i) / h)
    finish.map = enamel(w, h)
  }
  mesh(parent, geo, finish, 0, 0, z - depth)
  return finish
}
