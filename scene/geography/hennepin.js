import * as T from 'three'

export const origin = 60.73
export const skew = 0.00455
export const start = -21
const span = 190.5
export const end = start + span
export const pitch = span / 25
export const outer = 21.31
export const inner = 1.067
export const rail = 20.21
export const firstPost = start + 5.92
export const postSpacing = (end - start - 11.84) / 20
export const directions = [-1, 1]
export const station = (panel) => start + panel * pitch

const mid = (start + end) / 2
const approach = z => Math.max(0, z - 186)
function lift(z) {
  const d = approach(z), k = Math.min(d, 28)
  return .00053 * k * (2 * d - k) + .000131 * (d - k) ** 2
}
export const grade = z => 12.744 - .000131 * (z - mid) ** 2 + lift(z)
export const bend = z => .00272 * Math.max(0, z - 208) ** 2
export const drift = z => .00544 * Math.max(0, z - 208)
export const deckGLSL = `
  float deckX(vec3 p){
    float d=max(0.,p.z-208.);
    return p.x-.00272*d*d;
  }
  float deckHeight(float z){
    float d=max(0.,z-186.),k=min(d,28.);
    return 12.744-.000131*(z-74.25)*(z-74.25)+.00053*k*(2.*d-k)+.000131*(d-k)*(d-k);
  }
`
const xAxis = new T.Vector3(1, 0, 0)
export function tilt(z) {
  const fall = .000262 * (Math.min(214, z) - mid) - .00106 * Math.min(28, approach(z))
  return new T.Quaternion().setFromAxisAngle(xAxis, Math.atan(fall))
}

export const underDeckLights = []
for (const z of [162.4, 180.8, 195.9, 207.3, 230.7]) {
  for (const side of directions) {
    for (const reach of [6.46, 15.77]) {
      const x = bend(z) + side * reach
      underDeckLights.push({ x, y: grade(z) - 2.73, z, wing: side * Math.sign(reach - 11) })
    }
  }
}

const cos = Math.cos(skew)
const sin = Math.sin(skew)
const sideLimit = outer + 0.9
const offset = ({ x, z }) => (x - origin) * cos - z * sin - bend((x - origin) * sin + z * cos)
const deck = ({ x, z }) => grade((x - origin) * sin + z * cos)

function posts(position, flightFloor) {
  const along = (position.x - origin) * sin + position.z * cos
  const z = along - (along < 74 ? start : end)
  if (Math.abs(z) > 3.5 || position.y > 9) return
  const x = offset(position)
  const u = Math.abs(x) > 10.865 ? x - Math.sign(x) * 21.73 : x
  const correction = 3.42 - Math.max(Math.abs(u), Math.abs(z))
  if (correction <= 0) return
  const side = Math.abs(u) > Math.abs(z)
  const dir = Math.sign((side ? u : z) || 1)
  position.x += (side ? cos : sin) * dir * correction
  position.z += (side ? -sin : cos) * dir * correction
  position.y = Math.max(position.y, flightFloor(position.x, position.z))
}

export function sidewalkHeight(point, support) {
  if (point.z < -45 || point.z > 255 || Math.abs(offset(point)) >= sideLimit) return support
  const top = deck(point)
  return Math.abs(support - top) < .01 ? top + .1 : support
}

export function clearChannel(position, previous, flightFloor) {
  if (position.z < -45 || position.z > 255) return

  posts(position, flightFloor)
  const x = offset(position)
  const height = deck(position)
  const below = height - 3.4
  const above = height + 1.74
  if (Math.abs(x) >= sideLimit || position.y <= below || position.y >= above) return

  const from = offset(previous)
  if (Math.abs(from) >= sideLimit - 1e-8) {
    position.x += (Math.sign(from) * sideLimit - x) / cos
  } else {
    position.y = previous.y < deck(previous) ? below : above
  }
}

export function structureGap(position) {
  return Math.max(Math.abs(offset(position)) - outer, deck(position) - 2.64 - position.y)
}
