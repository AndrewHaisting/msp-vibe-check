export function fill(points, width, height, near, far, depth, color, tone) {
  const [x, y, z, u, v, w, a, b, c] = points
  const area = (u - x) * (b - y) - (v - y) * (a - x)
  if (Math.abs(area) < .0001) return
  const left = Math.max(0, Math.floor(Math.min(x, u, a)))
  const right = Math.min(width, Math.ceil(Math.max(x, u, a)))
  const top = Math.max(0, Math.floor(Math.min(y, v, b)))
  const bottom = Math.min(height, Math.ceil(Math.max(y, v, b)))
  for (let row = top; row < bottom; row++) for (let column = left; column < right; column++) {
    const dx = column + .5 - x, dy = row + .5 - y
    const t = (dx * (b - y) - dy * (a - x)) / area
    const s = ((u - x) * dy - (v - y) * dx) / area
    if (t < -1e-6 || s < -1e-6 || t + s > 1.000001) continue
    const i = row * width + column, d = z + t * (w - z) + s * (c - z)
    if (d < near || d < depth[i] || d > far) continue
    depth[i] = d
    if (color) color[i] = tone
  }
}
