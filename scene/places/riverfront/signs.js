import { recordingPen } from '../../compile/pen.js'
import { GLOW, PLAIN } from '../../library/finishes.js'

export function signPrinter(type) {
  const stamps = new Map()
  function stamp(key, width, height, draw) {
    if (stamps.has(key)) return stamps.get(key).place
    const panels = []
    const place = (center, right, up, glow = 0) => panels.push({ center, right, up, glow })
    stamps.set(key, { width, height, draw, panels, place })
    return place
  }
  function print(soup) {
    for (const { width, height, draw, panels } of stamps.values()) {
      if (!panels.length) continue
      const { pen, shapes } = recordingPen(type)
      draw(pen, width, height)
      for (const { center, right, up, glow } of panels) {
        const n = [right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]]
        const area = Math.hypot(...n) || 1
        n.forEach((v, k) => { n[k] = v / area })
        shapes.forEach(({ triangles, color }, order) => {
          const lift = .001 + order * .0007
          const corner = p => {
            const u = Math.min(1, Math.max(0, p.x / width)) - .5, v = .5 - Math.min(1, Math.max(0, p.y / height))
            return soup.vertex(center.map((c, k) => c + right[k] * u + up[k] * v + n[k] * lift), n, color, glow ? GLOW : PLAIN, 9, glow ? 90 : 0, Math.min(255, glow * 60))
          }
          for (let i = 0; i < triangles.length; i += 3) {
            const [a, b, c] = [corner(triangles[i]), corner(triangles[i + 1]), corner(triangles[i + 2])]
            soup.join(a, c, b)
          }
        })
      }
    }
  }
  return { stamp, print }
}
