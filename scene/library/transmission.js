export function canopyTransmission(density, width, height, depth, sun) {
  const data = new Uint8Array(density.length * 2).fill(255)
  const slice = width * height
  const sx = sun.x > 0 ? 1 : -1, sz = sun.z > 0 ? 1 : -1
  const x = Math.abs(sun.x), y = sun.y, z = Math.abs(sun.z)
  const major = Math.max(x, y, z)
  const axes = [[x, sx], [z, sz * slice], [y, width]]
  const direct = axes.splice(axes.findIndex(([size]) => size === major), 1)[0][1]
  const [[u, du], [v, dv]] = axes
  const f = u / major, g = v / major
  const leaf = (at, d) => {
    const a = at + 1 + 2 * direct
    const b = a + 2 * dv
    const light =
      (data[a] * (1 - f) + data[a + 2 * du] * f) * (1 - g) +
      (data[b] * (1 - f) + data[b + 2 * du] * f) * g
    data[at] = Math.round(data[at + 2 * width] * Math.exp(-d * .77))
    data[at + 1] = Math.round(light * Math.exp(-d / major))
  }
  for (let k = sz > 0 ? depth - 2 : 1; k >= 0 && k < depth; k -= sz)
    for (let j = height - 2; j >= 0; j--)
      for (let i = sx > 0 ? width - 2 : 1; i >= 0 && i < width; i -= sx) {
        const cell = i + j * width + k * slice
        leaf(cell * 2, density[cell])
      }
  return data
}
