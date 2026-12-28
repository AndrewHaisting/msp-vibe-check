import * as T from 'three'
import { toSun } from '../environment/sky.js'

export function trussShade(scene) {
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
  scene.userData.trussShade = map
  return (boom, dx, dz) => {
    const along = -(toSun.x * dx + toSun.z * dz) / toSun.y
    const across = (toSun.x * dz - toSun.z * dx) / toSun.y
    const base = boom ? 128 : 384
    ctx.restore()
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, base - 128, 2048, 256)
    ctx.clip()
    ctx.setTransform(25.6, 0, 0, 16, 0, base)
    return (t, u, h, d, v, k, w) => {
      if (Math.max(h, k) < 0.1) return
      ctx.beginPath()
      ctx.moveTo(t + h * along, u + h * across)
      ctx.lineTo(d + k * along, v + k * across)
      ctx.lineWidth = Math.max(0.026, w)
      ctx.stroke()
    }
  }
}
