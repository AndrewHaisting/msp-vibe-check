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
export const grade = (z) => 12.744 - 0.000131 * (z - mid) ** 2
const xAxis = new T.Vector3(1, 0, 0)
export const tilt = (z) => new T.Quaternion().setFromAxisAngle(xAxis, Math.atan(0.000262 * (z - mid)))
