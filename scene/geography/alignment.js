export function project([x, z, s, c]) {
  const k = 1 / Math.hypot(s, c)
  const dx = s * k,
    dz = c * k
  return {
    forward: (u, v) => [x + u * dz + v * dx, z - u * dx + v * dz],
    inverse: (u, v) => [(u - x) * dz - (v - z) * dx, (u - x) * dx + (v - z) * dz],
  }
}
export function curve(points, t) {
  const [start, a, da] = points[0]
  if (t <= start) return [a + (t - start) * da, da]
  for (let i = 1; i < points.length; i++) {
    const [r, b, db] = points[i]
    if (t > r) continue
    const [l, y, m] = points[i - 1]
    const w = r - l,
      q = (t - l) / w
    const change = b - y
    const s = w * m,
      h = 3 * change - 2 * s - w * db,
      k = s + w * db - 2 * change
    return [y + q * (s + q * (h + q * k)), (s + q * (2 * h + 3 * q * k)) / w]
  }
  const [end, y, slope] = points.at(-1)
  return [y + slope * (t - end), slope]
}
export function alignment(frame, plan, profile) {
  const { forward, inverse } = project(frame)
  function at(t) {
    const [u, m] = curve(plan, t),
      [y, slope] = curve(profile, t)
    const a = 1 / Math.sqrt(1 + m * m),
      b = a * m
    const [x, z] = forward(u, t),
      [xx, zz] = forward(u + b, t + a)
    const dx = xx - x,
      dz = zz - z
    const point = (l, h = 0, d = 0) => [u + a * l + b * d, y + h + d * slope * a, t - b * l + a * d]
    const world = (l, h = 0, d = 0) => [x + dz * l + dx * d, y + h + d * slope * a, z - dx * l + dz * d]
    return { u, t, y, x, z, dx, dz, slope, point, world }
  }
  function local(x, z) {
    const [l, v] = inverse(x, z)
    let t = v
    for (let i = 0; i < 3; i++) {
      const [u, m] = curve(plan, t)
      t += ((l - u) * m + v - t) / (1 + m * m)
    }
    const [u, m] = curve(plan, t)
    return [(l - u) * Math.sqrt(1 + m * m), t]
  }
  function distance(u, v) {
    const [x, m] = curve(plan, v)
    return Math.abs(u - x) / Math.sqrt(1 + m * m)
  }
  return { at, local, frame, distance }
}
