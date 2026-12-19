import { inlandZ, trailWest, trailEast, roadZ, roadHalf } from './profile.js'

// The three stair paths meet on a sloping surface. Cut the actual
// grass triangles and pave the cut faces, including at the T joints.
// A raised ribbon either floats or disappears as it crosses a hollow.
function split(polygon, distance) {
  const inside = [], outside = []
  let a = polygon.at(-1), da = distance(a)
  for (const b of polygon) {
    const db = distance(b)
    if (da * db < 0) {
      const t = da / (da - db)
      const p = a.map((v, i) => v + (b[i] - v) * t)
      inside.push(p)
      outside.push(p)
    }
    if (db <= 0) outside.push(b)
    if (db >= 0) inside.push(b)
    a = b
    da = db
  }
  return [inside, outside]
}

function tangent([x, z], [bx, bz]) {
  const dx = bx - x, dz = bz - z
  const length = Math.hypot(dx, dz)
  return { u: dx / length, v: dz / length, length }
}

function path(list, points, radius) {
  let station = 0
  const axes = points.slice(1).map((point, i) => tangent(points[i], point))
  // Share the bisecting line so neither side leaves a wedge at a bend.
  const cuts = points.map(([x, z], i) => {
    const a = axes[Math.max(i - 1, 0)], b = axes[Math.min(i, axes.length - 1)]
    return ([px, , pz]) => 0.5 * ((px - x) * (a.u + b.u) + (pz - z) * (a.v + b.v))
  })
  axes.forEach(({ u, v, length }, i) => {
    const [ax, az] = points[i], [bx, bz] = points[i + 1]
    const s = station
    const across = ([x, , z]) => (z - az) * u - (x - ax) * v
    const left = p => radius + across(p), right = p => radius - across(p)
    const start = cuts[i], end = p => -cuts[i + 1](p)
    function pave(point) {
      const [x, y, z] = point, from = start(point), to = end(point)
      return [x, y, z, s + length * from / (from + to), left(point), left(point), right(point), ...point.slice(7)]
    }
    const pad = radius * 1.6
    list.push({
      ax, az, dx: bx - ax, dz: bz - az, radius,
      x0: Math.min(ax, bx) - pad, x1: Math.max(ax, bx) + pad,
      z0: Math.min(az, bz) - pad, z1: Math.max(az, bz) + pad,
      planes: [left, right, start, end], pave,
    })
    station += length
  })
}

export function paths() {
  const park = [], street = []
  path(park, [[8.21, 171.2], [9.75, 173.08], [13.3, 177.3], [16.1, 180.2], [19.4, 182.9], [24.5, 184.9], [32.8, 186.5],
    [42.5, 185.2], [46.2, 184.3], [81.9, 160.95], [83.2, 160.3], [84.96, 159.89],
    [89.8, 159.6], [92.43, 159.83], [94.9, 160.3], [99.9, 162.7], [104.55, 165.95],
    [106.5, 168.4], [108.1, 171.7], [108.8, 174.8]], 1.43)
  path(park, [[82.7, 154.16], [83.23, 160.28]], 1.41)
  path(park, [[104.55, 165.95], [106.8, 165.7], [111.4, 166.2], [122.2, 164.1]], 1.03)
  path(park, [[16.45, 181.08], [19.69, 177.8]], 1.39)
  path(park, [[103.33, 169], [105.78, 166.53]], 1.39)
  // The small paved turnout at the tilted interpretive panel.
  path(park, [[116.02, 162], [118.84, 165.4]], 1.51)
  for (const x of [158.2, 220.9, 283.6]) {
    path(park, [[x - 0.2, inlandZ(x) - 1], [x + 1.51, trailWest(x + 1.3) + 1]], 1.21)
    path(street, [[x + 1.84, trailEast(x + 2.06) - 1], [x + 3.17, roadZ(x + 2.97) - roadHalf(x + 2.97) + 1]], 1.09)
  }
  path(park, [[470.8, 85.6], [474.4, 97.7]], 1.37)
  path(street, [[584.9, 41.7], [587.1, 50.2]], 2.27)
  return { park, street }
}

// Keep the long runs indexed and share a single material with the walk.
// Only the few cells along a connection need new vertices.
export function cutPaths(paths, grass, pavement) {
  return (a, b, c, d) => {
    const z0 = Math.min(a[2], d[2]), z1 = Math.max(b[2], c[2])
    let pieces
    for (const path of paths) {
      if (a[0] > path.x1 || d[0] < path.x0 || z0 > path.z1 || z1 < path.z0) continue
      pieces ??= [[a, b, c], [a, c, d]]
      const rest = []
      for (let polygon of pieces) {
        if (path.planes.some(plane => polygon.every(p => plane(p) < 0))) {
          rest.push(polygon)
          continue
        }
        for (const plane of path.planes) {
          const [inside, outside] = split(polygon, plane)
          if (outside.length > 2) rest.push(outside)
          polygon = inside
          if (polygon.length < 3) break
        }
        if (path.pave && polygon.length > 2) pavement.patch(polygon.map(path.pave))
      }
      pieces = rest
    }
    if (!pieces) return false
    for (const polygon of pieces) grass.patch(polygon)
    return true
  }
}
