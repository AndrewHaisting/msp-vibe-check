import { V, mix } from './kit.mjs'

export const PLAZA = 16.6
export const RIDGE = { x0: -168.8, x1: 125.3, y0: 98.3, z0: -31.6, fall: .0843, drift: .0887 }
export const PITCH = { north: .298, south: .226 }
export const STRIP = V(.205, 0, .979).normalize()

export const ridgeZ = x => RIDGE.z0 + RIDGE.drift * (x - RIDGE.x0)
export const ridgeY = x => RIDGE.y0 - RIDGE.fall * (x - RIDGE.x0)
export const roofY = (x, z) => {
  const d = z - ridgeZ(x)
  return ridgeY(x) - (d < 0 ? -d * PITCH.north : d * PITCH.south)
}
export const onRoof = (x, z, lift = 0) => V(x, roofY(x, z) + lift, z)

export const R = {
  tip: onRoof(-168.8, -31.6),
  nw: onRoof(-53.1, -107),
  nne: onRoof(70.5, -96),
  ne: onRoof(111.6, -69.5),
  east: onRoof(125.3, -5.515),
  se: onRoof(111.6, 83.5),
  sse: onRoof(65.5, 95),
  s: onRoof(-10, 104),
  sw: onRoof(-100.6, 91.6),
  w: onRoof(-121.8, -1.6),
}
export const FILM = [[-114.9, -4.9], [121.4, -1.6], [108.7, 80.8], [64.6, 91.6], [-9.6, 100.4], [-98.4, 88.6]]

const base = V(-126.6, PLAZA, -18.8)
export const W = {
  prowBase: base,
  prowK: mix(R.tip, base, .265),
  prowSoffit: mix(R.tip, base, .125),
  nwTop: V(-61.6, 57.5, -108.4), nwBase: V(-84.2, 10.6, -113.2),
  n1: V(65.5, 44.5, -107.5), n2: V(28.5, 10.4, -111.5), n3: V(87.5, 10, -95.5),
  neTop: V(128, 51, -64.5), neBase: V(128.5, 11.3, -65),
  e1Top: V(126.5, 67, -6.4), e1Base: V(134.5, 11.3, -13.8),
  e2Top: V(126.5, 66.2, 2.2), e2Base: V(137, 11.3, 21.9),
  se1: V(114, 47, 89), se2: V(131, 11.5, 43), se3: V(99.5, 12.3, 97),
  s3: V(67, 12.6, 100), sBase: V(-32.5, 12.4, 114), sTop: V(-8, 46.5, 108),
  swTop: V(-100.6, 64.9, 91.6), swBase: V(-102, PLAZA, 87.5),
}
export const westWall = (z, y, out = 0) => V(-126.6 + .2314 * (z + 18.8) + .0105 * (y - PLAZA) - out * .974, y, z + out * .2254)
export const WEST_OUT = V(-.974, 0, .2254)
export const DOOR_LINES = [-4.9, 11, 27.2, 43.3, 59.4, 75.3]
export const doorTop = z => 28.4 - (z + 4.9) * (5.8 / 80.2)

export const LEVEL = { club: 11.8, main: PLAZA, suites: 28.2, upper: 33.3, top: 47 }

function planarX(a, b, c, target) {
  const n = b.clone().sub(a).cross(c.clone().sub(a))
  target.x = a.x - (n.y * (target.y - a.y) + n.z * (target.z - a.z)) / n.x
}
planarX(W.n1, W.n3, W.neTop, W.neBase)
planarX(W.neTop, W.neBase, W.e1Base, W.e1Top)
W.e2Top.x = 128.8
planarX(W.se1, W.se2, W.e2Top, W.e2Base)
