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
const crown = (z) => 12.744 - 0.000131 * (z - mid) ** 2

// Ease the grade out of the main span parabola to the last two surveyed
// stations. The centre line starts turning as the cables reach the anchors.
const length = 40
const fall = -0.0048
const slope = -0.000262 * (end - mid)
const drop = 10.685 - crown(end)
const a = ((3 * drop) / length - 2 * slope - fall) / length
const b = (slope + fall - (2 * drop) / length) / length ** 2
const curvature = 0.00279
export const bend = (z) => curvature * Math.max(z - 208, 0) ** 2
export function grade(z) {
  if (z <= end) return crown(z)
  const t = Math.min(z - end, length)
  return crown(end) + t * (slope + t * (a + t * b)) + fall * (z - end - t)
}

// Unroll the approach for the existing deck-relative wear and lighting.
export const deckCoordinates = `
  if(stationP.z>${end}){
    float z=stationP.z;
    float t=min(z-${end},${length}.);
    float h=${crown(end)}+t*(${slope}+t*(${a}+t*${b}))+${fall}*(z-${end}-t);
    float d=max(z-208.,0.);
    stationP.xy-=vec2(${curvature}*d*d,h-(12.744-.000131*(z-74.25)*(z-74.25)));
  }`

const xAxis = new T.Vector3(1, 0, 0)
export const tilt = (z) =>
  new T.Quaternion().setFromAxisAngle(xAxis, Math.atan(0.000262 * (z - mid)))
