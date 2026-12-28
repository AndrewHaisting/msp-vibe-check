import { Color, Matrix4, Vector3 } from 'three'
import { level } from '../river/course.js'

const up = new Vector3(0, 1, 0)
const forward = [0, 1, 2, 0, 2, 3], back = [0, 2, 1, 0, 3, 2]
const metal = { instanceMatrix: 16, instanceColor: 3, finish: 4 }
const masonry = { position: 3, normal: 3, coating: 3, finish: 4, panelAt: 2 }

function surveyFrame([x, z, dx = 0, dz = 1], [u, v], heading) {
  const s = Math.sin(heading), c = Math.cos(heading)
  const rotation = Math.atan2(dx, dz) - heading
  if (x === u && z === v && !rotation) return
  return new Matrix4().makeRotationY(rotation).setPosition((x - u) * c - (z - v) * s, 0, (x - u) * s + (z - v) * c)
}

export function sections(geometry, origin, heading, {
  survey, motion, range = 0, riveted = false, water = level(...(survey ?? origin)), cast = true, reflect = !range,
} = {}, span) {
  const frame = survey && surveyFrame(survey, origin, heading)
  const direction = new Vector3(), point = new Vector3()
  const matrix = new Matrix4(), color = new Color()
  const axis = new Vector3(), side = new Vector3(), rise = new Vector3()
  const d1 = new Vector3(), d2 = new Vector3(), normal = new Vector3(), center = new Vector3()
  if (motion && (survey || range || riveted)) throw Error('A moving section needs its own local frame')
  const boxes = { surface: 'section', instance: 'box', attributes: metal, range, cast, reflect }
  if (motion) Object.assign(boxes, { motion, resident: true, cast: false, surface: 'vehicle' })
  const plates = { ...boxes, surface: 'riveted' }
  const profiles = { surface: 'profile', attributes: masonry, cast, reflect: true }
  function save(tint, light = 1, glow = 0, stone = 0) {
    const data = new Float32Array(23)
    if (frame) matrix.premultiply(frame)
    matrix.toArray(data)
    color.set(tint).toArray(data, 16)
    data.set([glow, light, stone, water], 19)
    if (motion && stone < 0) throw Error('Moving sections use the standard finish')
    geometry(riveted || stone < 0 ? plates : boxes, data)
  }
  function box(tint, u, y, t, w, h, d, light, glow, stone) {
    matrix.makeScale(w, h, d).setPosition(u, y, t)
    save(tint, light, glow, stone)
  }
  function beam(tint, a, b, w, h = w, light, glow, stone) {
    axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const len = axis.length()
    if (len < .0001) return
    axis.multiplyScalar(1 / len)
    if (Math.abs(axis.y) > .99999) side.set(1, 0, 0)
    else side.crossVectors(up, axis).normalize()
    rise.crossVectors(axis, side).normalize()
    matrix.makeBasis(side.multiplyScalar(w), rise.multiplyScalar(h), axis.multiplyScalar(len + .004))
    matrix.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
    save(tint, light, glow, stone)
  }
  function lamp(u, y, t, tint = 0xffbd70, size = .38, gain = 9) {
    box(tint, u, y, t, size, size * .68, size, .76, gain)
  }
  function face(points, light, glow, far, stone, normals, closed) {
    let reversed = false
    if (!normals) {
      const [a, b, c] = points
      normal.crossVectors(d1.subVectors(b, a), d2.subVectors(c, a)).normalize()
      if (closed && normal.dot(d1.subVectors(a, center)) < 0) {
        normal.negate()
        reversed = true
      }
    }
    const data = new Float32Array(60)
    for (let i = 0; i < 4; i++) {
      const k = i * 15
      const faceNormal = normals?.[i] ?? normal
      if (frame) {
        point.copy(points[i]).applyMatrix4(frame).toArray(data, k)
        direction.copy(faceNormal).transformDirection(frame).toArray(data, k + 3)
      } else {
        points[i].toArray(data, k)
        faceNormal.toArray(data, k + 3)
      }
      color.toArray(data, k + 6)
      data.set([i > 1 ? far : glow, light, stone, water, +(i === 1 || i === 2), +(i >= 2)], k + 9)
    }
    geometry(profiles, data, reversed ? back : forward)
  }
  let a = Array.from({ length: 4 }, () => new Vector3()), b = a.map(() => new Vector3())
  function panel(tint, corners, light = 1, glow = 0, stone = 0, normals) {
    color.set(tint)
    for (let i = 0; i < 4; i++) a[i].fromArray(corners[i] ?? corners[2])
    face(a, light, glow, glow, stone, normals)
  }
  function loft(tint, rings, light = 1, glow = 0, stone = 0) {
    if (rings.length < 2) return
    color.set(tint)
    for (let j = 0; j < 4; j++) a[j].fromArray(rings[0][j])
    const last = rings.length - 1
    for (let i = 1; i <= last; i++) {
      center.set(0, 0, 0)
      for (let j = 0; j < 4; j++) {
        b[j].fromArray(rings[i][j])
        center.add(a[j]).add(b[j])
      }
      center.multiplyScalar(.125)
      const intensity = typeof glow === 'function' ? glow((i - 1) / last) : glow
      const next = typeof glow === 'function' ? glow(i / last) : glow
      if (i === 1) face(a, light, intensity, intensity, stone, null, true)
      if (i === last) face(b, light, next, next, stone, null, true)
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4
        face([a[j], a[k], b[k], b[j]], light, intensity, next, stone, null, true)
      }
      const previous = a
      a = b
      b = previous
    }
  }
  function shadow(width, height) {
    const [x, z, dx = 0, dz = 1] = survey ?? [...origin, Math.sin(heading), Math.cos(heading)]
    const length = Math.hypot(dx, dz)
    if (!(width > 0 && length > 0)) throw Error('Invalid span')
    span(x, z, dx / length, dz / length, width, height)
  }
  if (motion) return { box, beam, lamp }
  return { box, beam, lamp, loft, panel, water, shadow }
}
