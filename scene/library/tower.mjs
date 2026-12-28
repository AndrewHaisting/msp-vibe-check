import { finishes } from './wall-finishes.js'
const { METAL } = finishes

export function tower(block, x, z, dx = 0.8826, dz = -0.47) {
  const place = (u, v) => [x + dx * u - dz * v, z + dz * u + dx * v]
  const rect = (u, v, w, d) => [
    place(u - w / 2, v - d / 2),
    place(u - w / 2, v + d / 2),
    place(u + w / 2, v + d / 2),
    place(u + w / 2, v - d / 2),
  ]
  function body(u, v, w, d, base, top, floors, color, style) {
    block(rect(u, v, w, d), base, top, floors, color, style, true)
  }
  function trim(u, v, w, d, base, top, color, style = METAL) {
    body(u, v, w, d, base, top, 1, color, style)
  }
  function ring(u, v, r, count = 40) {
    return Array.from({ length: count }, (_, i) => {
      const a = (i * 2 * Math.PI) / count
      return place(u + r * Math.cos(a), v + r * Math.sin(a))
    })
  }
  return { place, body, trim, ring }
}


export function rectangle(cx, cz, dx, dz, l, r, a, b) {
  return [
    [l, a],
    [l, b],
    [r, b],
    [r, a],
  ].map(([u, v]) => [cx + dx * u - dz * v, cz + dz * u + dx * v])
}
