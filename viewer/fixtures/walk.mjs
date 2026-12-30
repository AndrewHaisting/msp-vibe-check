import grades from './trail-grades.json' with { type: 'json' }

export function sampleRoute(parts) {
  const points = []
  for (const { nodes, profile } of parts) {
    let s = 0, k = 1
    for (let j = 1; j < nodes.length; j++) {
      const [, x, y, z] = nodes[j - 1], [, u, v, w] = nodes[j]
      const length = Math.hypot(u - x, w - z)
      const count = Math.ceil(length)
      for (let i = 0; i < count; i++) {
        const t = (i + .5) / count
        let floor = y + (v - y) * t
        if (profile) {
          const station = s + length * t
          while (k < profile.length - 1 && profile[k][0] < station) k++
          const [a, low] = profile[k - 1], [b, high] = profile[k]
          floor = low + (high - low) * (station - a) / (b - a)
        }
        points.push([x + (u - x) * t, floor, z + (w - z) * t])
      }
      s += length
    }
  }
  return points
}

export function withTrailDecks(routes) {
  const updated = { ...routes }
  for (const [name, stretches] of Object.entries(grades)) {
    const heights = routes[name].heights.slice()
    for (const [start, values] of stretches) {
      for (const [i, height] of values.entries()) {
        const k = start + i
        if (!Number.isInteger(height) || !(height > heights[k])) throw Error('Invalid trail elevation ' + name + ' ' + k)
        heights[k] = height
      }
    }
    updated[name] = { ...routes[name], heights }
  }
  return updated
}
