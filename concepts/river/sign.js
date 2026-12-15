import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { batch, canvasMap, mesh, V } from './model.js'
import { signFinish } from './enamel.js'
import { centerY, tilt, rim, panel, skirt } from './cap.js'
import { trestle } from './trestle.js'
import { lettering } from './lettering.js'

// National Register section 7, based on the county's 2015 scan. The sign is
// *not* square to the bridge. Its plane and top rail are fitted to 3DEP returns.
export const signCenter = V(0.36, 25.46, 2.78)
const signAngle = 0.32

// Keep bloom close to the hardware instead of putting a radial light over the
// whole sign. These two low-frequency irradiance maps are built once from the
// same paths as the tubes and bulbs. No captured photos, no text baked in.
function halo(parent, z) {
  let ctx
  const size = 24,
    resolution = 1024
  const map = canvasMap(resolution, resolution, (c) => {
    ctx = c
    c.translate(resolution / 2, resolution / 2)
    c.scale(resolution / size, -resolution / size)
    c.lineCap = c.lineJoin = 'round'
    c.globalCompositeOperation = 'lighter'
  })
  const glow = mesh(
    parent,
    new T.PlaneGeometry(size, size),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: 0xfff7ea,
      opacity: 0.86,
      fog: false,
    }),
    0,
    0,
    z,
  )
  glow.castShadow = glow.receiveShadow = false
  glow.renderOrder = 3
  return {
    dot(x, y, r, color, brightness) {
      const falloff = ctx.createRadialGradient(x, y, 0.012, x, y, r)
      falloff.addColorStop(0, 'rgba(' + color + ',' + brightness + ')')
      falloff.addColorStop(0.3, 'rgba(' + color + ',' + brightness * 0.43 + ')')
      falloff.addColorStop(1, 'rgba(' + color + ',0)')
      ctx.fillStyle = falloff
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
    },
    strip(path, color) {
      ctx.beginPath()
      path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      for (const [w, intensity] of [
        [1.26, 0.025],
        [0.69, 0.04],
        [0.35, 0.085],
        [0.205, 0.13],
        [0.13, 0.25],
        [0.08, 0.46],
      ]) {
        ctx.strokeStyle = 'rgba(' + color + ',' + intensity + ')'
        ctx.lineWidth = w
        ctx.stroke()
      }
    },
    setNight(n) {
      glow.visible = n
    },
  }
}

// Faceted cross-sections follow the actual bends. Merge runs by circuit rather
// than spend a separate draw for each bend, clip and hairpin.
function contours(parent, rig, bloom, m) {
  const shapes = new Map()
  const green = signFinish(0xc8ead4),
    cream = signFinish(0xeee5c2),
    red = signFinish(0x94372e)
  const colors = new Map([
    [green, '26,255,149'],
    [cream, '255,208,87'],
    [red, '255,54,20'],
  ])
  const socket = new T.CylinderGeometry(0.039, 0.045, 0.085, 6).rotateX(Math.PI / 2)
  function path(pts, mat, radius, canMount) {
    const samples = pts.map(([x, y, z]) => V(x, y, z))
    const points = [],
      normals = [],
      uv = [],
      index = []
    const n = 6
    const ring = pts.length > 3 && samples[0].distanceTo(samples.at(-1)) < 0.0001
    let length = 0,
      last = -0.41
    for (let i = 0; i < samples.length; i++) {
      const a = samples[i]
      const prev = samples[i - 1] ?? (ring ? samples.at(-2) : a)
      const next = samples[i + 1] ?? (ring ? samples[1] : a)
      const tangent = next.clone().sub(prev).normalize()
      const normal = V(-tangent.y, tangent.x, 0).normalize()
      const out = tangent.clone().cross(normal)
      if (i > 0) length += a.distanceTo(prev)
      if (length - last > 0.6 && colors.has(mat) && (!canMount || canMount(a.x, a.y))) {
        // Stands on the diamond reach down past the trim to the steel.
        const base = canMount ? 0 : a.z - 0.095
        const rise = a.z - base - 0.01
        const scale = canMount ? 0.62 : 1
        rig.place(socket, m.dark, V(a.x, a.y, base + 0.5 * rise), V(scale, scale, rise / 0.085))
        last = length
      }
      for (let k = 0; k < n; k++) {
        const theta = (k * Math.PI * 2) / n
        const v = normal.clone().multiplyScalar(Math.sin(theta)).addScaledVector(out, Math.cos(theta))
        points.push(...a.clone().addScaledVector(v, radius).toArray())
        normals.push(...v.toArray())
        uv.push(length, k / n)
        if (i > 0) {
          const b = i * n + k,
            c = i * n + ((k + 1) % n)
          index.push(b - n, b, c - n, c - n, b, c)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    if (!shapes.has(mat)) shapes.set(mat, [])
    shapes.get(mat).push(g)
    if (colors.has(mat)) bloom.strip(pts, colors.get(mat))
  }
  function finish() {
    for (const [mat, parts] of shapes) {
      const strip = mesh(parent, mergeGeometries(parts), mat)
      strip.castShadow = false
      for (const p of parts) p.dispose()
    }
    shapes.clear()
  }
  return {
    path,
    finish,
    green,
    cream,
    red,
    setNight(n) {
      green.emissive.set(n ? 0x39ffa8 : 0).multiplyScalar(3.3)
      cream.emissive.set(n ? 0xffdb86 : 0).multiplyScalar(2.7)
      red.emissive.set(n ? 0xff2013 : 0).multiplyScalar(3.45)
      bloom.setNight(n)
    },
  }
}

function frame(group, rig, circuit) {
  const enamel = signFinish(0x248451, { roughness: 0.52, metalness: 0.19, side: T.DoubleSide })
  function rounded(inset, z) {
    const pts = []
    const r = 2.42 - inset,
      w = 9.601 - inset,
      h = 7.925 - inset
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        cx = (i === 0 || i === 3 ? 1 : -1) * (w - r),
        cy = (i < 2 ? 1 : -1) * (h - r)
      for (let j = 0; j <= 18; j++) {
        const dir = a + (j * Math.PI) / 36
        pts.push([cx + r * Math.cos(dir), cy + r * Math.sin(dir), z])
      }
    }
    pts.push(pts[0])
    // Subdivide straight runs for regularly spaced porcelain stand-offs.
    return pts.flatMap((p, i) => {
      const prev = pts[i - 1]
      if (!prev) return [p]
      const steps = Math.ceil(Math.hypot(p[0] - prev[0], p[1] - prev[1]) / 0.3)
      return Array.from({ length: steps }, (_, s) => [
        T.MathUtils.lerp(prev[0], p[0], (s + 1) / steps),
        T.MathUtils.lerp(prev[1], p[1], (s + 1) / steps),
        z,
      ])
    })
  }
  const outer = rounded(0, 0.014),
    inner = rounded(0.312, 0.014)
  const shape = new T.Shape(outer.map(([x, y]) => new T.Vector2(x, y)))
  shape.holes = [new T.Path(inner.map(([x, y]) => new T.Vector2(x, y)))]
  mesh(
    group,
    new T.ExtrudeGeometry(shape, {
      depth: 0.092,
      bevelThickness: 0.019,
      bevelSize: 0.018,
      bevelSegments: 1,
    }),
    enamel,
    0,
    0,
    -0.116,
  )
  for (const inset of [0.05, 0.261]) circuit.path(rounded(inset, 0.062), circuit.green, 0.021)
  const clip = signFinish(0x3c4941, { metalness: 0.54, roughness: 0.7 })
  for (const side of [-1, 1]) {
    for (let i = -5; i <= 5; i++) {
      rig.box(clip, side * 9.442, i * 1.08, 0.014, 0.328, 0.071, 0.055)
      rig.box(clip, i * 1.37, side * 7.775, 0.014, 0.061, 0.325, 0.055)
    }
  }
  return (n) => enamel.emissive.set(n ? 0x057547 : 0)
}

// The roundel belongs to the diamond. The pale legs of the monogram
// meet the rim at the top and spread back out towards its lower corners.
function roundel(group, circuit) {
  const y = 3.44
  const cream = signFinish(0xf4efe1, { metalness: 0.1, roughness: 0.42 })
  const ink = signFinish(0x17181a, { roughness: 0.52 })
  const badge = new T.Group()
  badge.position.set(0, y, 0.101)
  group.add(badge)
  function disk(r, z, d, mat) {
    mesh(badge, new T.CylinderGeometry(r, r + 0.005, d, 72).rotateX(Math.PI / 2), mat, 0, 0, z)
  }
  disk(0.799, 0.019, 0.042, cream)
  disk(0.607, 0.042, 0.008, ink)
  const mark = new T.Shape(
    [
      [-0.53, -0.335],
      [-0.324, 0.53],
      [-0.21, 0.592],
      [0, 0.012],
      [0.21, 0.592],
      [0.324, 0.53],
      [0.53, -0.335],
      [0.355, -0.51],
      [0.22, 0.094],
      [0, -0.582],
      [-0.22, 0.094],
      [-0.355, -0.51],
    ].map(([u, v]) => new T.Vector2(u, v)),
  )
  mesh(badge, new T.ExtrudeGeometry(mark, { depth: 0.012, bevelEnabled: false }), cream, 0, 0, 0.045)
  const circle = Array.from({ length: 65 }, (_, i) => [
    0.769 * Math.cos((Math.PI * i) / 32),
    y + 0.769 * Math.sin((Math.PI * i) / 32),
    0.236,
  ])
  circuit.path(circle, circuit.green, 0.021)
  // Formed bends stay round even at the peaks of the M.
  const bars = new T.Path()
  bars.moveTo(-0.49, -0.52)
  bars.bezierCurveTo(-0.437, -0.21, -0.403, 0.13, -0.334, 0.48)
  bars.quadraticCurveTo(-0.273, 0.765, -0.204, 0.513)
  bars.lineTo(-0.056, 0.075)
  bars.quadraticCurveTo(0, -0.083, 0.056, 0.075)
  bars.lineTo(0.21, 0.53)
  bars.quadraticCurveTo(0.256, 0.724, 0.323, 0.489)
  bars.bezierCurveTo(0.376, 0.251, 0.437, -0.206, 0.49, -0.498)
  circuit.path(
    bars.getPoints(10).map(({ x, y: v }) => [x, y + v, 0.24]),
    circuit.green,
    0.023,
  )
}

function rhombus(parent, m) {
  const group = new T.Group()
  group.position.set(0, centerY, 0.2)
  group.rotation.z = tilt
  parent.add(group)
  const rig = batch(group),
    spill = halo(group, 0.34),
    circuit = contours(group, rig, spill, m)
  function polygon(scale) {
    return [
      [-9.26 * scale, 0],
      [0, 4.959 * scale],
      [9.26 * scale, 0],
      [0, -4.959 * scale],
    ]
  }
  panel(group, polygon(1), 0, 0.14, 0x39271d)
  const gold = panel(group, polygon(0.99), 0.045, 0.052, 0xebb039)
  const red = panel(group, polygon(0.954), 0.088, 0.043, 0xbf1920, true)
  const letters = lettering(group, rig, spill, 0.11)
  // Two runs of red tubing. The upper runs ride on taller stands where
  // they pass in front of the raised lettering. Ease each corner separately.
  for (const scale of [0.992, 0.961]) {
    const corners = polygon(scale).map(([x, y]) => new T.Vector2(x, y))
    const points = []
    const reach = (a, b) =>
      a.clone().addScaledVector(b.clone().sub(a).normalize(), a.x === 0 ? 0.075 : 0.16)
    for (let i = 0; i < 4; i++) {
      const here = corners[i],
        next = corners[(i + 1) % 4],
        prev = corners[(i + 3) % 4]
      const bend = new T.QuadraticBezierCurve(reach(here, prev), here, reach(here, next))
      points.push(...bend.getPoints(6))
      const a = bend.v2,
        b = reach(next, here)
      for (let j = 1; j < 48; j++) points.push(a.clone().lerp(b, j / 48))
    }
    points.push(points[0])
    const run = points.map(({ x, y }) => {
      const u = Math.abs(x)
      const lift =
        y > 0 ? T.MathUtils.smoothstep(u, 4.4, 5.63) * (1 - T.MathUtils.smoothstep(u, 8.12, 8.81)) : 0
      return [x, y, 0.19 + 0.148 * lift]
    })
    circuit.path(run, circuit.red, 0.018, letters.canMount)
  }
  roundel(group, circuit)
  for (let i = -7; i <= 7; i++) {
    const half = 4.5 * (1 - Math.abs(i) / 8)
    for (const y of [-half, half]) rig.sphere(m.rust, i * 1.12, y, 0.105, 0.053)
  }
  circuit.finish()
  rig.finish()
  return (n) => {
    red.emissive.set(n ? 0x650708 : 0)
    gold.emissive.set(n ? 0xaf3014 : 0)
    letters.setNight(n)
    circuit.setNight(n)
  }
}

export function landmark(scene, m) {
  const group = new T.Group()
  group.position.copy(signCenter)
  group.rotation.y = signAngle
  scene.add(group)
  trestle(group, m)
  const rig = batch(group),
    bloom = halo(group, 0.196),
    circuit = contours(group, rig, bloom, m)
  const frameLight = frame(group, rig, circuit)
  const ink = signFinish(0x342c21)
  const skirtLight = skirt(group, circuit, ink)
  panel(group, rim(1.18), -0.022, 0.135, 0x2f2923)
  const bevel = panel(group, rim(1.05), 0.019, 0.041, 0xc5c5bc)
  const black = panel(group, rim(0.04), 0.054, 0.032, 0x14161a, true)
  for (const k of [0.96, 0.075])
    circuit.path(
      rim(k).map(([x, y]) => [x, y, 0.116]),
      circuit.cream,
      0.026,
    )
  const seam = rim(0.58)
  for (let i = 0; i < 160; i += 4) {
    const [x, y] = seam[i]
    rig.sphere(ink, x, y, 0.044, 0.07)
  }
  const label = rhombus(group, m)
  rig.finish()
  circuit.finish()
  return (n) => {
    circuit.setNight(n)
    skirtLight(n)
    frameLight(n)
    bevel.emissive.set(n ? 0x785522 : 0)
    black.emissive.set(n ? 0x140e0a : 0)
    label(n)
  }
}
