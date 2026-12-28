export const width = 3840, height = 2304, left = -1320, top = -1640

export function brushes(add) {
  function dab(x, z, r, k = 1, channel = 0) {
    x -= left + .5
    z -= top + .5
    const rr = r * r
    for (let i = Math.max(1, Math.ceil(z - r)); i <= Math.min(height - 2, z + r); i++)
      for (let j = Math.max(1, Math.ceil(x - r)); j <= Math.min(width - 2, x + r); j++) {
        const d = ((x - j) ** 2 + (z - i) ** 2) / rr
        if (d >= 1) continue
        const value = Math.trunc(255 * k * (1 - d) ** 2)
        if (value) add(j, i, channel, value)
      }
  }
  function pool(x, z, size = 1) {
    dab(x, z, 12 * size, .24, 1)
    dab(x, z, 6.6 * size, .58, 1)
    dab(x, z, 3 * size, .25, 1)
    for (let i = 0; i < 10; i++) dab(x + i * .41 * size, z - i * .74 * size, .91, .19)
  }
  return { dab, pool }
}
