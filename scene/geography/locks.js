import { chambers } from '../river/course.js'

export const [upperLock, lowerLock, fordLock] = chambers.map(([x, z, c, s]) => [x, z, -s, c])

export function fordStation(u, t) {
  const [x, z, dx, dz] = fordLock
  const len = Math.hypot(dx, dz)
  return [x + (u * dz + t * dx) / len, z + (t * dz - u * dx) / len]
}
