import * as T from 'three'
import { V, seedRandom } from './model.js'
import { assembly, cast, directions, pitch, station, tilt, outer, inner, grade } from './alignment.js'
import { steelFinish } from './steel-light.js'

const mid = (outer + inner) * 0.5
const width = outer - inner
const yAxis = V(0, 1, 0)
const iron = new T.BoxGeometry()
const bolt = new T.CylinderGeometry(0.022, 0.026, 0.037, 6)
const horizontal = new T.CylinderGeometry(0.024, 0.026, 0.036, 6).rotateZ(Math.PI / 2)

function connector(depth, span, cut) {
  return cast([
    [-0.034, span, depth, cut],
    [0, span, depth, cut],
  ])
}
const node = connector(0.72, 1.08, 0.17)
const splice = connector(0.79, 1.31, 0.156)
const crossing = connector(0.405, 0.538, 0.086)

function framing(parts, paint, side, j) {
  const { run, member } = parts
  const a = station(j),
    center = a + pitch * 0.5
  // Section through one half of the suspended deck. Six longitudinal
  // stringers, with the shallow flange of each landing on a floor beam.
  for (let i = 0; i < 6; i++) {
    const x = side * (3.506 + 3.175 * i)
    run(paint, x, -0.803, center, 0.025, 0.68, pitch + 0.005, 0x97a39e)
    run(paint, x, -0.478, center, 0.295, 0.041, pitch + 0.004, 0x7e8783)
    run(paint, x, -1.119, center, 0.262, 0.036, pitch + 0.004, 0xbdcecb)
    run(paint, x, -1.803, a, 0.028, 1.367, 0.352, 0x899692)
    run(paint, x, -1.159, a, 0.389, 0.067, 0.471, 0xa8aead)
  }
  const x = side * mid
  run(paint, x, -1.822, a, width - 0.91, 1.397, 0.043, 0x94b4ab)
  run(paint, x, -1.159, a, width - 0.9, 0.055, 0.447, 0xadb5b6)
  run(paint, x, -2.538, a, width - 0.82, 0.051, 0.421)
  for (const line of [inner, outer]) {
    const k = line === outer ? -1 : 1
    const v = side * (line + k * 0.45)
    run(paint, v, -1.76, a, 0.085, 1.43, 0.637, 0x87999b)
    run(paint, v + side * k * 0.244, -1.845, a, 0.029, 1.36, 0.395, 0xbbc0be)
    member(node, paint, v + side * k * 0.105, -2.566, a, 1, 1, 1, 0xc7cbc6)
    // Outer pairs terminate at a flanged splice on each side of the web.
    for (let u = -3; u <= 3; u++)
      for (const w of [-0.236, -0.147, 0.147, 0.236])
        member(bolt, paint, v + side * k * 0.11 + u * 0.112, -2.61, a + w, 1, 1, 1, 0x828677)
  }
  member(splice, paint, x, -2.566, a, 1, 1, 1, 0xbdc3ba)
  for (const d of directions)
    for (let k = -4; k <= 4; k++)
      member(bolt, paint, x + k * 0.127, -2.603, a + d * 0.257, 1, 1, 1, 0x827b6c)
  // A pair of short crossed I-sections on either side of the centre
  // connection. The web and both flange edges catch light separately.
  for (const wing of directions) {
    const v = side * (mid + wing * (width - 0.9) * 0.25)
    for (const d of directions) {
      const angle = Math.atan2(d * pitch, (width - 0.9) * 0.5)
      const length = Math.hypot(pitch, (width - 0.9) * 0.5)
      const q = tilt(center).multiply(new T.Quaternion().setFromAxisAngle(yAxis, -angle))
      member(iron, paint, v, -2.381, center, length, 0.323, 0.023, 0xa6bebc, q)
      member(iron, paint, v, -2.222, center, length, 0.027, 0.171, 0x879391, q)
      member(iron, paint, v, -2.55, center, length, 0.028, 0.17, 0xe3e6da, q)
    }
    member(crossing, paint, v, -2.562, center, 1, 1, 1, 0xb7bbaf)
    for (const d of directions)
      for (let i = -1; i <= 1; i++)
        member(bolt, paint, v + d * 0.171, -2.61, center + i * 0.113, 1, 1, 1, 0x756d61)
  }
}

function stiffeners(parts, paint, side, j, tone) {
  const { run, member } = parts
  const z = station(j + 0.5)
  for (const line of [inner, outer]) {
    const x = side * line
    // The outer webs are closed boxes. No exposed ribs on the long face.
    run(paint, x, -1.428, z, 0.913, 2.258, pitch + 0.003, tone)
    run(paint, x, -0.294, z, 0.969, 0.043, pitch + 0.003, 0xe7eee8)
    run(paint, x, -2.544, z, 0.943, 0.055, pitch + 0.003, 0xe1dfd1)
    if (j % 2 !== 1) continue
    // Splices wrap the entire box and pick up the sunset along the edges.
    for (const d of directions) {
      run(paint, x, -1.428 + d * 1.151, z, 0.943, 0.044, 0.803, 0xc8cfc9)
      run(paint, x + d * 0.467, -1.428, z, 0.028, 2.212, 0.566, 0xcfdfdf)
      for (const k of directions) {
        for (let i = -7; i <= 7; i++)
          member(horizontal, paint, x + d * 0.494, -1.424 + i * 0.139, z + k * 0.178, 1, 1, 1, 0xb5b9af)
        for (let i = -3; i <= 3; i++) {
          member(bolt, paint, x + i * 0.114, -2.613, z + d * (0.171 + k * 0.071), 1, 1, 1, 0x7f8d89)
          if (line === outer && side === -1)
            member(bolt, paint, x + i * 0.114, -0.238, z + d * (0.171 + k * 0.071), 1, 1, 1)
        }
      }
    }
  }
}

// A narrow service run below the curb, interrupted by sealed junction boxes
// and a downspout at selected bays. Kept clear of the plate intersections.
function service(parts, paint, side, j) {
  const { run, beam } = parts
  const z = station(j),
    x = side * 18.61
  for (const u of [-0.079, 0.079]) {
    const a = x + u
    beam(paint, [a, grade(z) - 1.24, z], [a, grade(z + pitch) - 1.24, z + pitch], 0.074, true)
  }
  const p = z + pitch * 0.5
  run(paint, x, -1.29, p, 0.443, 0.043, 0.085, 0x9f978b)
  run(paint, x + side * 0.175, -0.86, p, 0.025, 0.876, 0.059, 0xa69e98)
  if (j % 4 === 3) {
    run(paint, x, -1.224, p - 0.34, 0.42, 0.344, 0.506, 0x8d9188)
    run(paint, x, -1.41, p - 0.34, 0.458, 0.041, 0.56, 0xc4beb2)
  }
  if (j % 2 === 0) {
    const h = grade(p)
    const d = side * 15.64
    beam(paint, [d, h - 0.44, p], [d, h - 1.63, p], 0.188, true)
    beam(paint, [d, h - 1.56, p], [d + 0.416 * side, h - 2.16, p], 0.19, true)
    beam(paint, [d + 0.416 * side, h - 2.104, p], [d + 0.416 * side, h - 2.61, p], 0.191, true)
    run(paint, d, -1.386, p, 0.235, 0.071, 0.245, 0x837262)
  }
}

export function girders(parent, m, night, time) {
  const paint = steelFinish(m, night, time)
  const random = seedRandom(1182)
  for (const side of directions) {
    const parts = assembly(parent)
    for (let j = -4; j < 37; j++) {
      const z = station(j + 0.5)
      if (j >= 0 && j < 25) {
        const tint = new T.Color(0xf5faf9).multiplyScalar(0.905 + random() * 0.108)
        stiffeners(parts, paint, side, j, tint)
        framing(parts, paint, side, j)
        service(parts, paint, side, j)
      } else {
        // Back spans switch to simple welded plate girders.
        for (let k = 0; k < 6; k++) {
          const x = side * (2.54 + k * 3.415)
          parts.run(paint, x, -1.48, z, 0.066, 2.04, pitch + 0.009)
          parts.run(paint, x, -2.49, z, 0.63, 0.042, pitch + 0.009)
        }
        parts.run(paint, side * 11.08, -1.48, station(j), 17.41, 1.93, 0.075, 0xa5a497)
      }
    }
    parts.finish()
  }
}
