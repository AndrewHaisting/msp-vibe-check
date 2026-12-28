import * as T from 'three'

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
      const data = new Uint8Array(size * size * 3)
      for (let i = 0; i < data.length; i++) data[i] = Math.min(255, 255 * Math.sqrt(energy[i]))
      energy = null
      const picture = { width: size, height: size, channels: 3, data }
      for (const [mat, tint] of receivers) {
        const { craft } = mat.userData
        craft.space = group
        craft.textures = { ...craft.textures, spill: picture }
        craft.glow = `
          vec3 bulbLight=texture2D(spill,.5+stationP.xy/20.).rgb;
          outgoingLight+=isDark*vec3(${tint.toArray().map(v => v.toFixed(4))})*bulbLight*bulbLight*smoothstep(-.4,.3,localFace.z);`
      }
    },
  }
}
