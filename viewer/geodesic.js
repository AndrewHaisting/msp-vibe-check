import { MathUtils, Quaternion, Vector3 } from 'three'
import { basis, basisAt, earthRadius, project, setBasis } from '../scene/globe.js'
import { climb } from '../scene/ascent.js'

const Y = new Vector3(0, 1, 0)
const { smoothstep } = MathUtils

// Carry an oriented tangent grid between two positions along the short
// great circle. Resolve the remaining twist around the vertical separately
// so an arrival has the original heading even after circling a pole.
export function greatCircle(from, to) {
  const a = Y.clone().applyQuaternion(from)
  const b = Y.clone().applyQuaternion(to)
  const axis = new Vector3().crossVectors(a, b)
  const angle = Math.atan2(axis.length(), a.dot(b))
  if (axis.lengthSq() < 1e-22) axis.set(1, 0, 0).applyQuaternion(from)
  else axis.normalize()
  const turn = new Quaternion().setFromAxisAngle(axis, angle).multiply(from).invert().multiply(to)
  const yaw = 2 * Math.atan2(turn.y, turn.w)
  const twist = Math.atan2(Math.sin(yaw), Math.cos(yaw))
  return {
    distance: angle * earthRadius,
    twist,
    at(q, u) {
      if (u <= 0) return q.copy(from)
      if (u >= 1) return q.copy(to)
      return q.setFromAxisAngle(axis, u * angle).multiply(from)
        .multiply(turn.setFromAxisAngle(Y, u * twist))
    },
  }
}

// For a distant return climb until the journey fits in the view. Traverse
// at altitude, then descend toward the destination. Cost depends on arc
// length in radians, even when the eye starts thousands of km away.
export function crossEarth(camera, a, b, target = basisAt(b)) {
  const from = camera ? basis(camera) : basisAt(a)
  const circle = greatCircle(from, target)
  const { distance } = circle
  const frame = new Quaternion()
  const crest = Math.max(a.y, b.y, 380, distance * .75)
  const summit = climb.seconds(crest)
  const up = summit - climb.seconds(a.y)
  const down = summit - climb.seconds(b.y)
  const rise = up * .51
  const fall = down * .53
  const sweep = Math.max(.35, Math.abs(circle.twist) * 1.12,
    distance * 1.6 * (1 / crest + 1 / earthRadius))
  // Finish climbing before traversing the long central arc. Overlap
  // the shoulders a little to avoid a long pause at the summit.
  const start = rise - Math.min(rise, 1.35, .28 * sweep)
  const end = start + sweep
  const descend = end - Math.min(fall, 1.35, .28 * sweep)
  const duration = descend + fall
  function adjust(p, t) {
    const u = smoothstep(t, start, end)
    circle.at(frame, u)
    if (u === 0) p.copy(a)
    else if (u === 1) p.copy(b)
    else project(p, frame)
    if (t <= 0) p.copy(a)
    else if (t >= duration) p.copy(b)
    else {
      const high = t < rise ? up * (1 - smoothstep(t, 0, rise)) : down * smoothstep(t, descend, duration)
      p.y = climb.height(summit - high)
    }
    if (camera && p === camera.position) setBasis(camera, frame)
  }
  return { duration, adjust }
}
