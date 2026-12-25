import { MathUtils, Quaternion, Vector3 } from 'three'

// At the sign the world axes are X downstream, Y up, Z toward downtown.
// The sphere's +Y pole in this coordinate system lies at the launch site.
// Keep the launch in metres, even when the rendered map has wrapped.
export const earthRadius = 6371008.8
export const launch = new Vector3(13.2, 1.85, 141)
export const cityEdge = 12500
export const globeEdge = 20000
const Y = new Vector3(0, 1, 0)
const axis = new Vector3()
const normal = new Vector3()
const rotation = new Quaternion()

export function range(p) {
  return Math.hypot(p.x - launch.x, p.z - launch.z)
}

// Within the survey this is an ordinary tangent plane. Beyond it XZ
// give distance and initial bearing from the sign, a useful address for
// the river pilot. Do not integrate motion in that chart at the antipode.
export function basisAt(p, into = new Quaternion(), weight = 1) {
  const x = p.x - launch.x, z = p.z - launch.z
  const d = Math.hypot(x, z)
  if (d === 0 || weight === 0) return into.identity()
  return into.setFromAxisAngle(axis.set(z / d, 0, -x / d), d * weight / earthRadius)
}

export function project(p, frame) {
  normal.copy(Y).applyQuaternion(frame)
  const r = Math.hypot(normal.x, normal.z)
  const distance = earthRadius * Math.atan2(r, normal.y)
  p.x = launch.x + (r > 0 ? distance * normal.x / r : distance)
  p.z = launch.z + (r > 0 ? distance * normal.z / r : 0)
  return p
}

export function basis(camera, into = new Quaternion()) {
  const { x, z } = camera.position
  const chart = camera.userData.chart
  return chart && x === chart.x && z === chart.z ? into.copy(chart.frame) : basisAt(camera.position, into)
}

export function setBasis(camera, frame) {
  const { x, z } = camera.position
  let chart = camera.userData.chart
  if (!chart) chart = camera.userData.chart = { frame: new Quaternion() }
  chart.frame.copy(frame)
  chart.x = x
  chart.z = z
}

// Parallel transport the entire frame. A held key follows a great circle,
// including straight across either geographic pole. Absorb the accumulated
// heading into the camera when hands pass back to the city coordinate grid.
const moving = new Quaternion()
export function travelGlobe(camera, x, z) {
  const d = Math.hypot(x, z)
  if (!d) return 0
  const p = camera.position
  if (range(p) < globeEdge && Math.hypot(p.x + x - launch.x, p.z + z - launch.z) < globeEdge) {
    p.x += x
    p.z += z
    return 0
  }
  basis(camera, moving)
  rotation.setFromAxisAngle(axis.set(z / d, 0, -x / d), d / earthRadius)
  moving.multiply(rotation).normalize()
  project(p, moving)
  if (range(p) >= globeEdge) {
    setBasis(camera, moving)
    return 0
  }
  camera.userData.chart = null
  const yaw = basisAt(p, rotation).invert().multiply(moving)
  return -2 * Math.atan2(yaw.y, yaw.w)
}

// Rotate sample directions, leaving the eye near (0, 1, 0) in sphere
// units. Carry the last metres of the tangent offset through the overlap.
// That preserves the small signed ray clearance on mobile GPUs.
export function globeView(camera, matrix) {
  const d = range(camera.position)
  const weight = MathUtils.smoothstep(d, cityEdge, globeEdge)
  if (weight === 0) matrix.identity()
  else {
    if (weight === 1) basis(camera, rotation)
    else basisAt(camera.position, rotation, weight)
    matrix.makeRotationFromQuaternion(rotation)
  }
  return 1 - weight
}

// Rotate the local axes into the same east, north and up as planet.glsl.
const azimuth = Math.atan2(.8543, .5197)
const east = Math.cos(azimuth)
const south = Math.sin(azimuth)
const latitude = 44.985378 * Math.PI / 180
const longitude = -93.264884
const sin = Math.sin(latitude), cos = Math.cos(latitude)
const { radToDeg, degToRad, euclideanModulo } = MathUtils
const polarAxis = new Vector3(-south * cos, sin, -east * cos)

export function north(camera) {
  const pole = normal.copy(polarAxis).applyQuaternion(basis(camera, rotation).invert())
  return Math.atan2(pole.x, -pole.z)
}

export function coordinates(p) {
  const n = normal.copy(Y).applyQuaternion(basisAt(p, rotation))
  const e = east * n.x - south * n.z
  const north = -south * n.x - east * n.z
  const lat = Math.atan2(sin * n.y + cos * north, Math.hypot(e, cos * n.y - sin * north))
  const lon = Math.atan2(e, cos * n.y - sin * north)
  return { lat: radToDeg(lat), lon: euclideanModulo(longitude + radToDeg(lon) + 180, 360) - 180 }
}

export function address(lat, lon, height = 0) {
  const phi = degToRad(lat), lambda = degToRad(lon - longitude)
  const e = Math.cos(phi) * Math.sin(lambda)
  const north = cos * Math.sin(phi) - sin * Math.cos(phi) * Math.cos(lambda)
  const up = sin * Math.sin(phi) + cos * Math.cos(phi) * Math.cos(lambda)
  const r = Math.hypot(e, north)
  const scale = r === 0 ? 0 : earthRadius * Math.atan2(r, up) / r
  return new Vector3(launch.x + scale * (east * e - south * north), height,
    launch.z + scale * (-south * e - east * north))
}
