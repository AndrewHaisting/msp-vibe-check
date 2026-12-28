import * as T from 'three'
import { toSun } from '../environment/sky.js'

export function trussShade() {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 2048, 512)
  ctx.strokeStyle = '#555'
  ctx.lineCap = 'round'
  const map = new T.CanvasTexture(canvas)
  map.flipY = false
  map.anisotropy = 4
  const rows = []
  function project(row, data) {
    if (rows[row] === data) return
    const [dx, dz, strokes] = JSON.parse(data)
    const along = -(toSun.x * dx + toSun.z * dz) / toSun.y
    const across = (toSun.x * dz - toSun.z * dx) / toSun.y
    const base = 128 + 256 * row
    ctx.fillRect(0, base - 128, 2048, 256)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, base - 128, 2048, 256)
    ctx.clip()
    ctx.setTransform(25.6, 0, 0, 16, 0, base)
    for (let i = 0; i < strokes.length; i += 7) {
      const t = strokes[i], u = strokes[i + 1], h = strokes[i + 2]
      const d = strokes[i + 3], v = strokes[i + 4], k = strokes[i + 5], w = strokes[i + 6]
      ctx.beginPath()
      ctx.moveTo(t + h * along, u + h * across)
      ctx.lineTo(d + k * along, v + k * across)
      ctx.lineWidth = Math.max(0.026, w)
      ctx.stroke()
    }
    ctx.restore()
    rows[row] = data
    map.needsUpdate = true
  }
  return { map, project }
}
