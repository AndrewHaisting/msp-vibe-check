import { MathUtils, Vector3 } from 'three'

function wind(x, z, time) {
  const wave = (x * .94 - z * .35) * .14 - time * .48 + .48 * Math.sin(z * .22 + time * .54)
  return (.24 + .76 * MathUtils.smoothstep(Math.sin(wave), -.08, .98)) * Math.sin(3.2 * time + x * 3.7 + z)
}

export function pickMeadow({ ray, near, far }, hits, mesh, data, shape, sources, time, month) {
  const root = new Vector3(), point = new Vector3()
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  for (let i = 0; i < mesh.geometry.instanceCount; i++) {
    const base = i * 6
    const { x, y, z } = root.fromArray(data, base)
    const height = Math.abs(data[base + 3])
    if (ray.distanceSqToPoint(root) > (.4 + height * 1.68) ** 2) continue
    const dx = data[base + 4], dz = data[base + 5]
    const fade = 1 - MathUtils.smoothstep(ray.origin.distanceTo(root), 16, 34)
    const flower = month >= 6 && month <= 10 && data[base + 3] >= .18 && dx >= .27
    const sway = .4 * height * wind(x, z, time)
    function tip(p, k) {
      const u = shape[k], h = shape[k + 1], v = shape[k + 2]
      if (h > 1.18 && !flower) return p.set(x, y - .05, z)
      return p.set(x + dx * u - dz * v + Math.max(0, h) ** 2 * sway,
        y + h * height * fade - .014, z + dz * u + dx * v)
    }
    for (let k = 0; k < shape.length; k += 9) {
      if (!ray.intersectTriangle(tip(a, k), tip(b, k + 3), tip(c, k + 6), false, point)) continue
      const distance = point.distanceTo(ray.origin)
      if (distance < near || distance > far) continue
      const { tile, site, source } = sources[i]
      hits.push({ object: mesh, instanceId: i, point: point.clone(), distance, detail: {
        point: point.toArray(), site, tile, source, surface: 'meadow', finish: 'grass',
        shader: 'scene/library/meadow.js', texture: 'scene/environment/woodland-shade.js',
        cost: { tier: 1, role: 'tuft', triangles: shape.length / 9, meshBytes: shape.byteLength,
          poseBytes: 24, url: tile + '/meadow' },
      } })
    }
  }
}
