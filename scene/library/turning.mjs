const turn = (sides, point) => Array.from({ length: sides }, (_, i) => point(i * Math.PI * 2 / sides))

export function oval(radius, half, depth, sides = 32) {
  if (!half) return turn(sides, angle => [Math.cos(angle) * radius, Math.sin(angle) * radius, depth])
  const arc = count => Array.from({ length: sides / 2 + 1 }, (_, i) => {
    const angle = (count + 2 * i / sides) * Math.PI
    return [Math.cos(angle) * radius, Math.sin(angle) * radius + (count ? -half : half), depth]
  })
  return [...arc(0), ...arc(1)]
}

export function turned(make, kind, center, profile, tint, sides = 16, seed = 0, wear = 0, up = false) {
  const [x, y, z] = center
  const rings = profile.map(([radius, h]) => turn(sides, angle => {
    const u = Math.cos(angle) * radius, v = Math.sin(angle) * radius
    return up ? [x + u, y + h, z - v] : [x + u, y + v, z + h]
  }))
  make.loft(kind, rings, tint, seed, wear)
}

export function wire(make, kind, path, radius, normal, tint, seed = 0, wear = 0, sides = 8, closed = false) {
  const length = path.length
  const rings = path.map((p, i) => {
    const before = path[closed ? (i + length - 1) % length : Math.max(0, i - 1)]
    const after = path[closed ? (i + 1) % length : Math.min(length - 1, i + 1)]
    const [x, y, z] = after.map((v, j) => v - before[j])
    const [a, b, c] = normal
    const tangent = [b * z - c * y, c * x - a * z, a * y - b * x]
    const magnitude = Math.hypot(...tangent)
    if (magnitude < 1e-9) throw Error('Wire needs a bend plane')
    return turn(sides, angle => p.map((n, k) =>
      n + radius * (tangent[k] * Math.cos(angle) / magnitude + normal[k] * Math.sin(angle))))
  })
  if (closed) rings.push(rings[0])
  make.loft(kind, rings, tint, seed, wear)
}
