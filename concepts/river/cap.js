import * as T from 'three'
import { mesh, canvasMap } from './model.js'
import { signFinish } from './enamel.js'

const tau = 2 * Math.PI
// The folds and the diamond share an axis within the green frame.
// Fit to the front elevation, with the frame as the scale reference.
export const centerY = 1.66
export const tilt = 0.111
const c = Math.cos(tilt),
  s = Math.sin(tilt)
function plate(x, y) {
  return [x * c - y * s, centerY + y * c + x * s]
}
// Two profiles fitted independently in the diamond's coordinate system.
// The silver band widens towards the sides, especially along the upper arc.
// Blend between top and bottom under the diamond, where the join is concealed.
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
export function rim(band = 1) {
  return Array.from({ length: 161 }, (_, i) => plate(...cap((i * tau) / 160, band)))
}

// The white rim is about 47'5" across. In the photographs the outer
// pleats flare past it. Their spacing narrows around the ends of the cap.
const folds = 11
function flutedEdge(a, band) {
  const t = 2 * a - 1
  const angle = t * (1.66 - 0.177 * t * t)
  const [x, y] = cap(Math.PI - angle, 0.72)
  const roll = Math.cos(a * folds * tau)
  const lip = (0.5 - 0.5 * roll) ** 0.84
  const flare = t * (1.77 - 0.406 * t * t)
  const endX = (7.96 - 0.235 * lip) * Math.sin(flare)
  const endY = -(8.94 - 0.517 * lip) * Math.cos(t * (1.53 - 0.16 * t * t))
  // Most of the relief is the enamel artwork. Keep a shallow return
  // and a slight curl in the actual sheet metal around the bottom.
  const z =
    -0.097 + band * (-0.054 + 0.045 * roll + 0.009 * Math.cos(2 * a * folds * tau)) - 0.055 * band ** 12
  return [...plate(T.MathUtils.lerp(x, endX, band), T.MathUtils.lerp(y, endY, band)), z]
}

// One painted bay. Keep the inset oval, rolled edges and lower arch
// readable down to a few pixels across by filtering them as a texture.
function pleatPaint() {
  const map = canvasMap(384, 512, (ctx) => {
    ctx.scale(384, 512)
    const dark = '#2f3034',
      gray = '#585960',
      silver = '#92979a',
      pearl = '#bdc0be',
      white = '#e5e6db'
    const fill = (color, d) => {
      ctx.fillStyle = color
      ctx.fill(new Path2D(d))
    }
    ctx.fillStyle = dark
    ctx.fillRect(0, 0, 1, 1)
    for (let side = 0; side < 2; side++) {
      ctx.save()
      if (side) {
        ctx.translate(1, 0)
        ctx.scale(-1, 1)
      }
      fill(silver, 'M-.01 0 H.34 Q.125 .49 .116 1 H-.01Z')
      fill(pearl, 'M-.01 0 H.17 C.228 .28 .079 .53 .074 1 H-.01Z')
      fill(white, 'M.08 .19 C.095 .23 .08 .61 .01 .93 Q.09 .88 .126 .42Z')
      fill(gray, 'M.14 .96 Q.15 .28 .367 .166 Q.266 .66 .242 1Z')
      fill(white, 'M.148 .95 Q.133 .45 .304 .225 C.247 .416 .244 .787 .217 .94Z')
      fill(gray, 'M.24 .5 Q.3 .63 .518 .608 L.51 .686 Q.345 .66 .24 .574Z')
      ctx.restore()
    }
    fill(silver, 'M.266 .401 C.258 .08 .742 .08 .734 .401 Q.723 .602 .5 .597 Q.27 .59 .266 .401Z')
    fill(pearl, 'M.312 .363 C.32 .108 .644 .121 .68 .348 Q.697 .537 .496 .531 Q.297 .545 .312 .363Z')
    fill(gray, 'M.226 1 Q.245 .639 .50 .643 Q.755 .639 .774 1Z')
    fill(silver, 'M.27 1 Q.294 .708 .50 .705 Q.72 .708 .73 1Z')
    fill(pearl, 'M.29 1 Q.325 .799 .50 .796 Q.683 .788 .71 1Z')
    fill(dark, 'M0 0 H1 V.128 H0 Z M0 .974 H1 V1 H0 Z')
  })
  map.wrapS = T.RepeatWrapping
  return map
}

// Paired returns over each scallop. The outer legs run into the light
// above the rolled hem. A second curve connects the legs at mid-height.
function contourTubes(light, ink) {
  const hem = Array.from({ length: folds * 32 + 1 }, (_, i) => i / (folds * 32))
  light.path(
    hem.map((a) => flutedEdge(a, 1)),
    ink,
    0.04,
  )
  function forward(a, v, depth = 0.093) {
    const [x, y, z] = flutedEdge(a, v)
    return [x, y, z + depth]
  }
  light.path(
    hem.map((a) => forward(a, 0.898)),
    light.cream,
    0.025,
  )
  const leg = new T.Path()
  leg.moveTo(0.154, 0.895)
  leg.bezierCurveTo(0.162, 0.62, 0.201, 0.336, 0.295, 0.214)
  leg.quadraticCurveTo(0.317, 0.18, 0.309, 0.245)
  leg.quadraticCurveTo(0.275, 0.475, 0.391, 0.554)
  const arc = new T.Path()
  arc.moveTo(0.154, 0.891)
  arc.quadraticCurveTo(0.206, 0.699, 0.391, 0.554)
  arc.quadraticCurveTo(0.5, 0.544, 0.609, 0.554)
  arc.quadraticCurveTo(0.794, 0.699, 0.846, 0.891)
  const prong = leg.getPoints(8)
  const bar = arc.getPoints(9)
  for (let i = 0; i < folds; i++) {
    const home = (u, v) => forward((i + u) / folds, v)
    for (const right of [false, true])
      light.path(
        prong.map(({ x, y }) => home(right ? 1 - x : x, y)),
        light.cream,
        0.023,
      )
    light.path(
      bar.map(({ x, y }) => home(x, y)),
      light.cream,
      0.023,
    )
  }
}

export function skirt(parent, light, ink) {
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
      // The central panels lie in the shade of the rim, while the
      // shallower folds outboard expose more of their silver faces.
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
  const skirt = signFinish(0xffffff, {
    map: pleatPaint(),
    vertexColors: true,
    roughness: 0.67,
    metalness: 0.09,
    side: T.DoubleSide,
  })
  mesh(parent, geo, skirt)
  contourTubes(light, ink)
  return (night) => skirt.emissive.set(night ? 0x2b1908 : 0)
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
