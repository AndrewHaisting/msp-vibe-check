export const origin = [-655.1, -2015.6]
export const south = [.85832, .51311]
export const heading = Math.atan2(-south[1], south[0])

export function toBlock(x, z) {
  const dx = x - origin[0], dz = z - origin[1]
  return [dx * south[0] + dz * south[1], dz * south[0] - dx * south[1]]
}

export function toRiver(x, z) {
  return [origin[0] + x * south[0] - z * south[1], origin[1] + x * south[1] + z * south[0]]
}
