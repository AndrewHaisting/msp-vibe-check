import * as T from 'three'
import { definePlace } from '../define.mjs'
import { panelWorks } from '../../library/porcelain/panel-works.mjs'
import { signCenter, signAngle } from '../../geography/grain-belt.js'
import { centerY, tilt, rim, panel, skirt } from './cap.mjs'
import { trestle } from './trestle.mjs'
import { lettering } from './lettering.mjs'
import { skyline } from './skyline.mjs'

function contours(works, rig) {
  const shapes = new Map()
  const green = 'mintNeon', cream = 'ivoryNeon', red = 'redNeon'
  const socket = new T.CylinderGeometry(.039, .045, .085, 6).rotateX(Math.PI / 2)
  function path(pts, surface, radius, canMount) {
    if (!shapes.has(surface)) shapes.set(surface, [])
    shapes.get(surface).push([pts, radius])
    if (![green, cream, red].includes(surface)) return
    let length = 0, last = -.41, prev
    for (const [x, y, z] of pts) {
      const a = new T.Vector3(x, y, z)
      if (prev) length += a.distanceTo(prev)
      prev = a
      if (length - last <= .6 || canMount && !canMount(x, y)) continue
      const base = canMount ? 0 : z - .095
      const rise = z - base - .01
      const scale = canMount ? .62 : 1
      rig.place(socket, 'oxide', new T.Vector3(x, y, base + .5 * rise), new T.Vector3(scale, scale, rise / .085))
      last = length
    }
  }
  function finish() {
    for (const [surface, runs] of shapes)
      works.stamp(surface, { kind: 'circuit', runs }, 0, 0, 0, { cast: false })
  }
  return { path, finish, green, cream, red }
}

function frame(works, rig, circuit, projector) {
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
  const path = points => points.map(([x, y]) => [x, y])
  works.punch('frameGreen', [[path(outer), path(inner)]], {
    depth: .092, bevelThickness: .019, bevelSize: .018, bevelSegments: 1,
  }, -.116, { circuit: [0, 0], ...projector })
  for (const inset of [.05, .261]) circuit.path(rounded(inset, .062), circuit.green, .021)
  for (const side of [-1, 1]) {
    for (let i = -5; i <= 5; i++) {
      rig.box('frameClip', side * 9.442, i * 1.08, .014, .328, .071, .055)
      rig.box('frameClip', i * 1.37, side * 7.775, .014, .061, .325, .055)
    }
  }
}

function roundel(works, circuit) {
  const y = 3.44
  function disk(radius, z, depth, surface) {
    works.stamp(surface, { kind: 'disc', radius, depth, circuit: [0, y] }, 0, y, .101 + z)
  }
  disk(.799, .019, .042, 'medallion')
  disk(.607, .042, .008, 'medallionInk')
  const mark = [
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
  ]
  works.stamp('medallion', { kind: 'press', paths: [[mark]], options: { depth: .012, bevelEnabled: false }, circuit: [0, y] }, 0, y, .146)
  const circle = Array.from({ length: 65 }, (_, i) => [
    0.769 * Math.cos((Math.PI * i) / 32),
    y + 0.769 * Math.sin((Math.PI * i) / 32),
    0.236,
  ])
  circuit.path(circle, circuit.green, 0.021)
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

function rhombus(works) {
  const rig = works.rig(), circuit = contours(works, rig)
  function polygon(scale) {
    return [
      [-9.26 * scale, 0],
      [0, 4.959 * scale],
      [9.26 * scale, 0],
      [0, -4.959 * scale],
    ]
  }
  panel(works, polygon(1), 0, .14, 'backingPlate')
  panel(works, polygon(.99), .045, .052, 'goldLeaf', true)
  panel(works, polygon(.954), .088, .043, 'scarlet', true)
  const canMount = lettering(works, .11)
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
    circuit.path(run, circuit.red, 0.018, canMount)
  }
  roundel(works, circuit)
  for (let i = -7; i <= 7; i++) {
    const half = 4.5 * (1 - Math.abs(i) / 8)
    for (const y of [-half, half]) rig.sphere('railRust', i * 1.12, y, 0.105, 0.053)
  }
  circuit.finish()
}

function sign(context) {
  const { outside, plate, projector } = panelWorks(context, signCenter.y, {
    centerY, tilt, depth: .2, span: 21, resolution: 1792,
  })
  trestle(outside)
  const rig = outside.rig(), circuit = contours(outside, rig)
  frame(outside, rig, circuit, projector)
  skirt(outside, circuit, 'capInk')
  panel(outside, rim(1.18), -.022, .135, 'capBack')
  panel(outside, rim(1.05), .019, .041, 'capBevel', true)
  panel(outside, rim(.04), .054, .032, 'capBlack', true)
  for (const k of [0.96, 0.075])
    circuit.path(
      rim(k).map(([x, y]) => [x, y, 0.116]),
      circuit.cream,
      0.026,
    )
  const seam = rim(0.58)
  for (let i = 0; i < 160; i += 4) {
    const [x, y] = seam[i]
    rig.sphere('capInk', x, y, 0.044, 0.07)
  }
  rhombus(plate)
  circuit.finish()
}

export const site = definePlace({
  id: 'grain-belt-sign', origin: [signCenter.x, signCenter.z], heading: signAngle, floor: 0,
  closeArea: [-9.8, 11.3, -3.6, 9.8, 33.85, .59],
  hold: 2.15, distant: skyline,
}, { skin: sign })
