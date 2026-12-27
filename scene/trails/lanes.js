import { lettering } from './markers.js'

export function streetPlate(signs, name, aspect = 1) {
  return signs.stamp('plate-' + name, 296, 69, (ctx, w, h) => {
    ctx.fillStyle = '#10519d'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#f3edcf'
    ctx.lineWidth = 2
    ctx.strokeRect(3, 3, w - 6, h - 6)
    lettering(ctx, name, w / 2, h / 2, (w - 27) * aspect, 42, '#fff7eb', 630)
  })
}

export function stencil(signs, green = false) {
  return signs.stamp('cycle-' + green, 140, 288, (ctx, w, h) => {
    if (green) {
      ctx.fillStyle = '#308966'
      ctx.fillRect(0, 0, w, h)
    }
    ctx.strokeStyle = '#f2ebd4'
    ctx.fillStyle = '#f2ebd4'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 6
    function line(...points) {
      ctx.beginPath()
      for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
      ctx.stroke()
    }
    for (const x of [33, 107]) {
      ctx.beginPath()
      ctx.ellipse(x, 216, 21.8, 29.5, 0, 0, 2 * Math.PI)
      ctx.stroke()
    }
    line(33, 216, 48, 171, 67, 216, 33, 216)
    line(67, 216, 92, 173, 48, 173)
    line(107, 216, 87, 151, 103, 151)
    line(48, 157, 48, 173)
    line(37, 157, 55, 157)
    ctx.beginPath()
    ctx.moveTo(70, 16)
    for (const [x, y] of [
      [110, 77],
      [80, 67],
      [80, 123],
      [60, 123],
      [60, 67],
      [30, 77],
    ])
      ctx.lineTo(x, y)
    ctx.fill()
  })
}
export function trackMark(tile, point, side, forward, width = 1.241, length = 2.76, glow = 0.031) {
  const a = point(-width / 2, 0)
  const b = point(width / 2, 0)
  const c = point(0, -length / 2)
  const d = point(0, length / 2)
  tile(
    point(0, 0),
    b.map((v, i) => side * (v - a[i])),
    d.map((v, i) => forward * (v - c[i])),
    glow,
  )
}
