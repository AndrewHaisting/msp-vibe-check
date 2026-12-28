import { Vector3 } from 'three'

export function plane(x, z, nx, nz) {
  return (u, y, d = 0) => [x + nz * u + nx * d, y, z - nx * u + nz * d]
}

export function rectangle(site, map, tint, center, y, w, h, depth, light = 1, glow = 0, finish = 0) {
  const l = center - w * 0.5,
    r = center + w * 0.5,
    b = y - h * 0.5,
    t = y + h * 0.5
  site.panel(
    tint,
    [map(l, b, depth), map(r, b, depth), map(r, t, depth), map(l, t, depth)],
    light,
    glow,
    finish,
  )
}

export function drum(
  site,
  x,
  z,
  radius,
  bottom,
  top,
  tint,
  light = 1,
  steps = 24,
  lid = tint,
  finish = 0,
  glow = 0,
) {
  function edge(i) {
    const a = (i * 2 * Math.PI) / steps
    const n = new Vector3(Math.cos(a), 0, Math.sin(a))
    const u = x + radius * n.x,
      v = z + radius * n.z
    return { n, b: [u, bottom, v], t: [u, top, v] }
  }
  let a = edge(0)
  for (let i = 1; i <= steps; i++) {
    const b = edge(i)
    site.panel(tint, [a.b, a.t, b.t, b.b], light, glow, finish, [a.n, a.n, b.n, b.n])
    if (lid != null) site.panel(lid, [b.t, a.t, [x, top, z]], light, glow)
    a = b
  }
}
