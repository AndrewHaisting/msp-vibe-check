export const methods = new Set('save restore translate rotate scale beginPath closePath moveTo lineTo rect arc ellipse quadraticCurveTo bezierCurveTo stroke fill strokeRect fillRect clearRect clip setLineDash fillText strokeText'.split(' '))
export const styles = new Set('fillStyle strokeStyle lineCap lineJoin lineWidth miterLimit font textAlign textBaseline shadowColor shadowOffsetX shadowOffsetY shadowBlur globalAlpha globalCompositeOperation'.split(' '))

export function lettering(ctx, text, x, y, width, height, tint, weight = 700) {
  if (ctx.lettering) return ctx.lettering(text, x, y, width, height, tint, weight)
  ctx.save()
  ctx.font = weight + ' 100px Arial, sans-serif'
  ctx.fillStyle = tint
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.translate(x, y + height * 0.5)
  ctx.scale(width / ctx.measureText(text).width, height / 71)
  ctx.fillText(text, 0, 0)
  ctx.restore()
}

export function signFrame(x = 0, z = 0, dx = 0, dz = 1) {
  const len = Math.hypot(dx, dz)
  dx /= len
  dz /= len
  const rotate = ([u, y, t]) => [u * dz + t * dx, y, t * dz - u * dx]
  return (tile, position, width, height, nx, nz, glow = 0, roll = 0) => {
    const ca = Math.cos(roll),
      sa = Math.sin(roll)
    const [u, y, v] = rotate(position)
    tile(
      [x + u, y, z + v],
      rotate([nz * ca * width, sa * width, -nx * ca * width]),
      rotate([-nz * sa * height, ca * height, nx * sa * height]),
      glow,
    )
  }
}

export function fitText(ctx, text, x, width, height, layers) {
  if (ctx.fitText) return ctx.fitText(text, x, width, height, layers)
  const scale = width / ctx.measureText(text).width
  ctx.save()
  ctx.scale(scale, height)
  for (const [dx, y, color] of layers) {
    if (color) ctx.fillStyle = color
    ctx.fillText(text, x / scale + dx, y)
  }
  ctx.restore()
}
