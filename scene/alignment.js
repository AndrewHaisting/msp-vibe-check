import * as T from 'three'

export const origin = 60.73
export const skew = 0.00455
export const start = -21
export const span = 190.5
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
// The suspended deck is crowned. Through the last 28 m of the back
// span the approaches flatten out, then turn toward downtown.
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
