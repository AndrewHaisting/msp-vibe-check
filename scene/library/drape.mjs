function clip(polygon, distance) {
  const out = []
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length]
    const from = distance(...a), to = distance(...b)
    if (from >= 0) out.push(a)
    if ((from < 0 && to > 0) || (from > 0 && to < 0)) {
      const t = from / (from - to)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out
}

export function drapeTile(polygon, [left, top, right, bottom], sample, lift, draw) {
  let points = polygon
  for (const side of [x => x - left, x => right - x, (_, z) => z - top, (_, z) => bottom - z]) {
    points = clip(points, side)
    if (points.length < 3) return
  }
  const w = right - left, h = bottom - top
  const a = sample(left, top), b = sample(right, top), c = sample(left, bottom), d = sample(right, bottom)
  const kink = a + d - b - c
  const diagonal = (x, z) => (x - left) / w + (z - top) / h - 1
  function project(piece) {
    if (piece.length < 3) return
    draw(piece.map(([x, z]) => {
      const u = (x - left) / w, v = (z - top) / h
      const y = a + (b - a) * u + (c - a) * v + kink * Math.max(0, u + v - 1)
      return [x, y + lift, z]
    }))
  }
  if (Math.abs(kink) < lift) project(points)
  else {
    project(clip(points, diagonal))
    project(clip(points, (x, z) => -diagonal(x, z)))
  }
}
