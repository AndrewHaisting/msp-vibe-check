import { Vector3, MathUtils } from 'three'

export function pickWoodland({ ray, near, far }, hits, mesh, data, owners, focus, time) {
  const { index, attributes, drawRange } = mesh.geometry
  const { position, anchor, detail } = attributes
  const root = new Vector3(), point = new Vector3(), center = new Vector3()
  const vertex = [], order = index.array
  const smooth = MathUtils.smoothstep
  for (let j = 0; j < mesh.geometry.instanceCount; j++) {
    const owner = owners[j]
    if (!owner) continue
    const i = j * data.stride, values = data.array
    const { x, y, z } = root.fromArray(values, i)
    const h = values[i + 3], w = values[i + 4], lean = values[i + 5]
    center.set(x, y + h * .51, z)
    if (ray.distanceSqToPoint(center) > (h * (.64 + .31 * w)) ** 2) continue
    const c = values[i + 6], s = values[i + 7]
    const scale = ray.origin.distanceTo(root) / focus
    const fall = Math.min(1, h * .113) * (1 - smooth(scale, 145, 241))
    const length = drawRange.count
    const cache = new Set()
    function at(k) {
      if (cache.has(k)) return vertex[k]
      cache.add(k)
      const start = anchor.getW(k), woody = detail.getZ(k) < 0
      const growth = start ? 1 - smooth(scale, start * .55, start) : woody ? 1 : .49 + .51 * smooth(scale, 22, 289)
      const p = vertex[k] ??= new Vector3()
      p.fromBufferAttribute(position, k).lerp(point.fromBufferAttribute(anchor, k), 1 - growth)
      const lift = p.y, u = p.x * w + lift * lift * lean, v = p.z * w
      p.set(x + (c * u - s * v) * h, y + lift * h, z + (s * u + c * v) * h)
      if (!fall) return p
      const phase = (p.x * .94 - p.z * .35) * .14 - time * .48 + .48 * Math.sin(p.z * .22 + time * .54)
      const wave = .24 + .76 * smooth(Math.sin(phase), -.08, .98)
      const flutter = Math.sin(time * 3.9 + p.x * 2.1 + p.z * .77)
      let bend = wave * MathUtils.clamp(lift, 0, 1) ** 2 * (.15 + .089 * Math.sin(time * 1.36 - p.x * .32 + p.z * .21))
      if (!woody) bend += wave * detail.getY(k) * .079 * (.74 + .5 * flutter)
      const swing = bend * fall
      p.x += .97 * swing
      p.y -= (.28 + .23 * flutter) * swing
      p.z -= .35 * swing
      return p
    }
    for (let k = 0; k < length; k += 3) {
      if (!ray.intersectTriangle(at(order[k]), at(order[k + 1]), at(order[k + 2]), false, point)) continue
      const distance = point.distanceTo(ray.origin)
      if (distance < near || distance > far) continue
      const { tile, site, source } = owner
      const woody = detail.getZ(order[k]) < 0
      const bytes = position.array.byteLength + anchor.array.byteLength + detail.array.byteLength + index.array.byteLength
      hits.push({ object: mesh, instanceId: j, point: point.clone(), distance, detail: {
        point: point.toArray(), site, tile, source, surface: 'woodland', finish: woody ? 'branch' : 'leaf',
        shader: 'scene/library/woodland.js', texture: 'scene/assets/' + (woody ? 'bark' : 'sprays') + '.webp',
        cost: { tier: 0, role: 'tree', triangles: length / 3, meshBytes: bytes, poseBytes: 48, url: tile + '/woodland' },
      } })
    }
  }
}
