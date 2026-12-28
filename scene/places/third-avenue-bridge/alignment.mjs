export const axes = [
  [-144.6, 429.7, -0.119, 13.21],
  [-114.43, 426.1, -0.085, 13.88],
  [-81, 424.11, -0.012, 14.28, 9.14],
  [-9.4, 428.3, 0.13, 14.89, 6.1],
  [60.4, 437.56, 0.132, 15.3, 6.1],
  [130.4, 446.82, 0.132, 15.66, 6.1],
  [200.3, 456.05, 0.132, 15.86, 6.1],
  [272.1, 460.24, -0.025, 15.82, 9.14],
  [317.9, 453.28, -0.29, 15.53, 4.24],
  [361.6, 434.4, -0.561, 15.06, 9.14],
  [388, 419.39, -0.572, 14.56],
  [414.9, 404, -0.575, 13.97],
]
export const start = axes[0][0],
  end = axes.at(-1)[0]
export function alignment(t) {
  let i = 1
  while (i < axes.length - 1 && axes[i][0] < t) i++
  const [a, x, m, y] = axes[i - 1],
    [b, X, M, Y] = axes[i]
  const d = b - a,
    v = (t - a) / d
  const B = (3 * (X - x)) / d - 2 * m - M,
    A = M - m - 2 * B
  const slope = m + v * (2 * B + A * v)
  const h = 1 / Math.hypot(1, slope)
  return [x + d * v * (m + v * (B + (v * A) / 3)) - 438, 100 - t, y + (Y - y) * v, h, slope * h]
}

export function row(t) {
  const [x, z, y, c, s] = alignment(t)
  const at = (u, h, v = 0) => [x + c * u + s * v, h, z + s * u - c * v]
  function band(u, l, r, w, W = w) {
    return [at(u - w / 2, l), at(u + w / 2, l), at(u + W / 2, r), at(u - W / 2, r)]
  }
  return { at, band, y }
}
