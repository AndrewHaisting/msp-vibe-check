import { nearDetail } from '../detail.js'

export function trim(site, range = 270) {
  const mesh = site.finish()
  nearDetail(mesh.geometry, range)
}

export function ring(n, rx = 1, rz = rx, rotation = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n + rotation
    return [rx * Math.cos(a), rz * Math.sin(a)]
  })
}

export function edges(plan, draw) {
  plan.forEach((p, i) => draw(p, plan[(i + 1) % plan.length], i))
}

export function shell(site, plan) {
  return (color, y, h, a = 1, b = a, light = 1, stone = 0, glow = 0) => {
    edges(plan, ([x, z], [u, v]) => {
      const end = (k, height) => [
        [x * k, height, z * k],
        [u * k, height, v * k],
        [u * 0.0001, height, v * 0.0001],
        [x * 0.0001, height, z * 0.0001],
      ]
      site.loft(color, [end(a, y), end(b, y + h)], light, glow, stone)
    })
  }
}

export function guard(site, plan, y, scale, tint, spacing = 0.18) {
  edges(plan, ([x, z], [u, v]) => {
    const count = Math.ceil((Math.hypot(x - u, z - v) * scale) / spacing)
    for (let j = 0; j < count; j++) {
      const w = j === 0 ? 0.088 : 0.031
      site.box(
        tint,
        (x + ((u - x) * j) / count) * scale,
        y + 0.525,
        (z + ((v - z) * j) / count) * scale,
        w,
        1.05,
        w,
      )
    }
    for (const h of [0.18, 0.87, 1.04])
      site.beam(tint, [x * scale, y + h, z * scale], [u * scale, y + h, v * scale], 0.075, 0.058)
  })
}

export function orient(site, x, z, dx, dz) {
  const len = Math.hypot(dx, dz)
  const c = dz / len,
    s = dx / len
  const turn = ([u, y, v]) => [x + c * u + s * v, y, z - s * u + c * v]
  function box(tint, u, y, v, w, h, d, ...style) {
    if (d > w) site.beam(tint, turn([u, y, v - d * 0.5]), turn([u, y, v + d * 0.5]), w, h, ...style)
    else site.beam(tint, turn([u - w * 0.5, y, v]), turn([u + w * 0.5, y, v]), d, h, ...style)
  }
  function panel(tint, corners, light, glow, finish, normals) {
    site.panel(
      tint,
      corners.map(turn),
      light,
      glow,
      finish,
      normals?.map((n) => n.clone().set(c * n.x + s * n.z, n.y, -s * n.x + c * n.z)),
    )
  }
  function beam(tint, start, end, ...style) {
    site.beam(tint, turn(start), turn(end), ...style)
  }
  function loft(tint, rings, ...style) {
    site.loft(
      tint,
      rings.map((r) => r.map(turn)),
      ...style,
    )
  }
  return { box, beam, loft, panel, turn }
}
