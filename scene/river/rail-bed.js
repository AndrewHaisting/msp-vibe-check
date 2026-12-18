// BNSF Wayzata Subdivision. Distances in metres from the island end
// of the main truss, increasing toward the downtown riverwalk.
export const islandRail = [-246.02, 42.2, -0.204, 0.979]
export const railHeight = (t) => 7.88 - Math.max(0, t) * 0.0048 + Math.min(0, t) * 0.00356

export function railOffset(x, z) {
  if (x < -320 || x > -116 || z < -404 || z > 300) return Infinity
  return (x + 246.02) * 0.979 + (z - 42.2) * 0.204
}

// Coarse bank triangles otherwise come through the ballast on the
// island. Carry a narrow cut to each approach, leaving the trees above.
export function trackBed(x, z, y) {
  const d = Math.abs(railOffset(x, z))
  if (d > 25 || y < 4) return y
  const t = -(x + 246.02) * 0.204 + (z - 42.2) * 0.979
  const bed = railHeight(t) - 0.53
  return Math.min(y, bed + Math.max(0, d - 8.25) * (Math.abs(t + 148) < 36 ? 1.33 : 0.45))
}

// Street approaches through the wooded portions of the island.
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

export function streetGrade(t) {
  if (t < -38) return 14.754 + (t + 38) * 0.067
  if (t < -16) return 15.634 + (t + 16) * 0.04
  if (t > 21) return 14.006 - (t - 21) * 0.093
  return 14.93 - 0.044 * t
}
