export const islandRail = [-246.02, 42.2, -0.204, 0.979]
export const railHeight = (t) => 7.88 - Math.max(0, t) * 0.0048 + Math.min(0, t) * 0.00356

export const islandCrossings = [
  { center: -20.22, skew: -0.193, low: -9.43, high: 4.28, half: 2.7 },
  { center: -269.1, skew: -0.105, low: -6.94, high: 8.14, half: 3.6 },
]

export function alongRail(x, z) {
  return -(x + 246.02) * 0.204 + (z - 42.2) * 0.979
}

export function railOffset(x, z) {
  if (x < -320 || x > -116 || z < -404 || z > 300) return Infinity
  return (x + 246.02) * 0.979 + (z - 42.2) * 0.204
}

export function trackBed(x, z, y) {
  const d = Math.abs(railOffset(x, z))
  if (d > 25 || y < 4) return y
  const t = alongRail(x, z)
  const bed = railHeight(t) - 0.53
  return Math.min(y, bed + Math.max(0, d - 8.25) * (Math.abs(t + 148) < 36 ? 1.33 : 0.45))
}

export function roadside(x, z) {
  if (x < -304 || x > -145) return z
  const center =
    z > 0 && x < -213 && x > -269
      ? 22.4
      : z > -136 && z < -82
        ? -102.56
        : z < -194 && x < -162 && x > -220
          ? -221.1 + (x + 191) * 0.1
          : null
  if (center === null || Math.abs(z - center) > 8.8) return z
  return center + (z < center ? -8.8 : 8.8)
}

const profile = [
  [-111, 10.67],
  [-94.7, 10.915],
  [-86, 11.23],
  [-66, 12.65],
  [-40, 14.63],
  [-28, 15.31],
  [-20, 15.49],
  [-12, 15.55],
  [-4, 15.41],
  [4, 14.998],
  [12, 14.35],
  [22, 13.603],
  [38, 12.085],
  [50, 11.21],
  [62, 10.2],
  [70, 9.668],
  [77, 9.473],
]
export const deckSections = [-20, -12, -4, 4, 12, 22]
export function streetGrade(t) {
  for (let i = 1; i < profile.length; i++) {
    const [end, y] = profile[i]
    if (t > end) continue
    const [start, h] = profile[i - 1]
    return h + ((t - start) / (end - start)) * (y - h)
  }
  return 9.473
}

const length = Math.hypot(islandRail[2], islandRail[3])
export function railPoint(u, t) {
  return [-246.02 + (u * 0.979 - t * 0.204) / length, 42.2 + (u * 0.204 + t * 0.979) / length]
}
