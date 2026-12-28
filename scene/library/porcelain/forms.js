import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { foldedSheet } from './fold.js'

function tubes(runs) {
  const parts = runs.map(([pts, radius]) => {
    const samples = pts.map(([x, y, z]) => new T.Vector3(x, y, z))
    const points = [],
      normals = [],
      uv = [],
      index = []
    const n = 6
    const ring = pts.length > 3 && samples[0].distanceTo(samples.at(-1)) < 0.0001
    let length = 0
    for (let i = 0; i < samples.length; i++) {
      const a = samples[i]
      const prev = samples[i - 1] ?? (ring ? samples.at(-2) : a)
      const next = samples[i + 1] ?? (ring ? samples[1] : a)
      const tangent = next.clone().sub(prev).normalize()
      const normal = new T.Vector3(-tangent.y, tangent.x, 0).normalize()
      const out = tangent.clone().cross(normal)
      if (i > 0) length += a.distanceTo(prev)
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
    return g
  })
  return mergeGeometries(parts)
}

function pressed({ paths, options }) {
  const points = list => list.map(([x, y]) => new T.Vector2(x, y))
  const shapes = paths.map(([outer, ...holes]) => {
    const shape = new T.Shape(points(outer))
    shape.holes = holes.map(path => new T.Path(points(path)))
    return shape
  })
  return new T.ExtrudeGeometry(shapes, options)
}

function sockets(compact) {
  const rings = [
    [0.031, -0.003, 0x2b2422],
    [0.03, 0.002, 0x635441],
    [0.024, 0.005, 0x40302a],
    [0.022, 0.015, 0x39291c],
    [0.021, 0.019, 0x9b805e],
    [0.012, 0.019, 0x473530],
  ]
  const collar = new T.LatheGeometry(
    rings.map(([r, h]) => new T.Vector2(r, h)),
    compact ? 4 : 8,
  ).rotateX(Math.PI / 2)
  const colors = new T.BufferAttribute(new Float32Array(collar.attributes.position.count * 3), 3)
  const tints = rings.map((row) => new T.Color(row[2]))
  for (let i = 0; i < colors.count; i++) {
    const { r, g, b } = tints[i % rings.length]
    colors.setXYZ(i, r, g, b)
  }
  return collar.setAttribute('color', colors)
}

function globe(compact) {
  const radius = 0.0226,
    arc = Math.PI - Math.asin(0.013 / radius)
  const dome = new T.SphereGeometry(radius, compact ? 5 : 9, compact ? 3 : 5, 0, 2 * Math.PI, 0, arc).rotateX(
    Math.PI / 2,
  )
  dome.userData.mirror = new T.SphereGeometry(radius * 1.08, 5, 2, 0, 2 * Math.PI, 0, arc).rotateX(Math.PI / 2)
  if (!compact) {
    dome.userData.proxy = new T.SphereGeometry(radius, 6, 3, 0, 2 * Math.PI, 0, arc).rotateX(Math.PI / 2)
    dome.userData.focus = 1 / 13
  }
  return dome
}

function mold(form, compact) {
  switch (form.kind) {
    case 'press': return pressed(form)
    case 'circuit': return tubes(form.runs)
    case 'fluted': return foldedSheet(form)
    case 'socket': return sockets(compact)
    case 'globe': return globe(compact)
    case 'disc': return new T.CylinderGeometry(form.radius, form.radius + .005, form.depth, 72).rotateX(Math.PI / 2)
    default: throw Error('Unknown form ' + form.kind)
  }
}

function coordinates(shape, key, locate) {
  const pos = shape.attributes.position
  const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2)
  for (let i = 0; i < pos.count; i++)
    uv.setXY(i, ...locate(pos.getX(i), pos.getY(i)))
  shape.setAttribute(key, uv)
}

export function formedShape(form, compact = false) {
  const geo = mold(form, compact)
  const { circuit, sheet, lamps } = form
  if (circuit) coordinates(geo, 'uv1', (x, y) => [.5 + (x + circuit[0]) / 20, .5 + (y + circuit[1]) / 20])
  if (sheet) {
    const [tilt, center] = sheet
    const c = Math.cos(tilt), s = Math.sin(tilt)
    coordinates(geo, 'uv2', (x, y) => {
      const u = c * x + s * (y - center), v = c * (y - center) - s * x
      return [.5 + u * 100 / 2048, (940 + v * 100) / 1600]
    })
  }
  if (lamps) coordinates(geo, 'uv', (x, y) => [.5 + x / 16, .5 + y / 6])
  return geo
}
