import * as T from 'three'

// Stationary light on the enamel, local to each assembly. Integrate
// the tube as a row of short emitters. Each point falls off with the
// cosine of incidence and inverse squared distance to the surface.
export function spillMap(group) {
  const scale = 40,
    size = scale * 20
  let energy = new Float32Array(size * size * 3)
  const receivers = new Map()
  function point(x, y, height, light, power) {
    const u = (x + 10) * scale - 0.5,
      v = (y + 10) * scale - 0.5,
      h = height * scale
    const radius = Math.ceil(h * 4.5),
      h2 = h * h,
      edge = 1 / (radius * radius)
    const y0 = Math.max(0, Math.ceil(v - radius)),
      y1 = Math.min(size - 1, v + radius)
    const x0 = Math.max(0, Math.ceil(u - radius)),
      x1 = Math.min(size - 1, u + radius)
    for (let j = y0; j <= y1; j++) {
      const dy2 = (j - v) ** 2
      for (let i = x0; i <= x1; i++) {
        const d2 = dy2 + (i - u) ** 2
        if (d2 * edge >= 1) continue
        const cos2 = h2 / (h2 + d2)
        const e = power * cos2 * Math.sqrt(cos2) * (1 - d2 * edge)
        const k = 3 * (j * size + i)
        energy[k] += light[0] * e
        energy[k + 1] += light[1] * e
        energy[k + 2] += light[2] * e
      }
    }
  }
  return {
    // Effective offsets from the enamel. The same map serves the
    // face, the edges and the thin returns behind the letters.
    dot(x, y, tint) {
      point(x, y, 0.057, [0.55 * tint.r, 0.248 * tint.g, 0.087 * tint.b], 1)
    },
    strip(path, light) {
      for (let j = 1; j < path.length; j++) {
        const [x, y] = path[j - 1],
          dx = path[j][0] - x,
          dy = path[j][1] - y
        const len = Math.hypot(dx, dy),
          steps = Math.ceil(len / 0.058)
        const h = 0.089
        for (let i = 0; i < steps; i++) {
          const t = (i + 0.5) / steps
          point(x + t * dx, y + t * dy, h, light, len / (2 * h * steps))
        }
      }
    },
    coat(mat, color, gain = 1) {
      receivers.set(mat, new T.Color(color).multiplyScalar(gain))
    },
    finish() {
      const data = new Uint8ClampedArray(size * size * 4)
      for (let p = 0; p < size * size; p++) {
        data[p * 4] = energy[p * 3] * 255
        data[p * 4 + 1] = energy[p * 3 + 1] * 255
        data[p * 4 + 2] = energy[p * 3 + 2] * 255
        data[p * 4 + 3] = 255
      }
      energy = null
      const map = new T.DataTexture(new Uint8Array(data.buffer), size, size)
      map.channel = 1
      map.generateMipmaps = true
      map.minFilter = T.LinearMipmapLinearFilter
      map.magFilter = T.LinearFilter
      map.anisotropy = 4
      map.needsUpdate = true
      // Project in each assembly's local XY. The crest is nested inside
      // the diamond, and the skirt already uses its first UVs for paint.
      group.updateWorldMatrix(true, true)
      const plane = group.matrixWorld.clone().invert()
      group.traverse((obj) => {
        if (!receivers.has(obj.material)) return
        const local = new T.Matrix4().multiplyMatrices(plane, obj.matrixWorld)
        const pos = obj.geometry.getAttribute('position')
        const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2)
        const p = new T.Vector3()
        for (let i = 0; i < pos.count; i++) {
          p.fromBufferAttribute(pos, i).applyMatrix4(local)
          uv.setXY(i, 0.5 + p.x / 20, 0.5 + p.y / 20)
        }
        obj.geometry.setAttribute('uv1', uv)
        obj.material.emissiveMap = map
      })
    },
    setNight(n) {
      for (const [mat, tint] of receivers) mat.emissive.copy(tint).multiplyScalar(Number(n))
    },
  }
}
