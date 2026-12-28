import { atStone } from '../../geography/stone-track.js'
import { stencil, trackMark } from '../../library/lanes.js'
import { lettering, signFrame } from '../../library/ink.js'
import { sides } from '../../library/spans.js'

function engraving(signs) {
  return signs.stamp('civil-landmark', 432, 285, (ctx, w, h) => {
    const gold = '#ffdea0'
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#806b53')
    g.addColorStop(0.29, '#4c4339')
    g.addColorStop(0.47, '#383333')
    g.addColorStop(0.74, '#5c5649')
    g.addColorStop(1, '#353434')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.lineWidth = 6
    ctx.strokeStyle = gold
    ctx.strokeRect(3, 3, w - 6, h - 6)
    ctx.fillStyle = '#184b70'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(189, 78)
    ctx.lineTo(243, 78)
    ctx.quadraticCurveTo(243, 126, 216, 137)
    ctx.quadraticCurveTo(189, 126, 189, 78)
    ctx.stroke()
    ctx.fill()
    ctx.shadowColor = '#201511'
    ctx.shadowOffsetX = 1
    ctx.shadowOffsetY = 2
    const text = (str, y, w, h) => lettering(ctx, str, 216, y, w, h, gold, 600)
    text('NATIONAL HISTORIC', 30, 246, 16)
    text('CIVIL ENGINEERING LANDMARK', 54, 363, 16)
    text('ASCE', 98, 39, 9)
    text('1852', 117, 22, 8)
    text('STONE ARCH BRIDGE', 161, 331, 23)
    text('GREAT NORTHERN RAILWAY', 190, 288, 14)
    text('ST. ANTHONY FALLS   •   MINNEAPOLIS', 214, 299, 10)
    text('CONSTRUCTED  1882–1883                       DESIGNATED  1974', 256, 376, 11)
  })
}

function disc(signs) {
  return signs.stamp('arch-hatch', 176, 176, (ctx) => {
    for (let i = 0; i < 7; i++) {
      ctx.beginPath()
      ctx.arc(88, 88, 88 - i * 6, 0, Math.PI * 2)
      ctx.fillStyle = ['#55504a', '#98928a', '#454237', '#766956', '#403f3a', '#6b675c', '#5d5752'][i]
      ctx.fill()
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      ctx.beginPath()
      ctx.arc(88 + 61 * Math.cos(a), 88 + 61 * Math.sin(a), 3.8, 0, Math.PI * 2)
      ctx.fillStyle = '#28231d'
      ctx.fill()
    }
    lettering(ctx, 'MPLS', 88, 88, 66, 16, '#97948c')
  })
}

export function stoneSigns(site, signs) {
  const icon = stencil(signs)
  const walk = signs.stamp('walk-only', 126, 108, (ctx) => lettering(ctx, 'WALK', 63, 54, 122, 92, '#e6dcc7'))
  const path = signs.stamp('bike-path', 126, 175, (ctx) => {
    lettering(ctx, 'BIKE', 63, 42, 105, 73, '#e6dcc7')
    lettering(ctx, 'PATH', 63, 134, 119, 73, '#e6dcc7')
  })
  const name = signs.stamp('stone-plate', 413, 83, (ctx, w, h) => {
    ctx.fillStyle = '#185449'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#eee5cf'
    ctx.lineWidth = 3
    ctx.strokeRect(4, 4, w - 8, h - 8)
    lettering(ctx, 'Stone Arch Bridge', w / 2, h / 2, 373, 44, '#fff3df')
  })
  const blue = signs.stamp('stone-direction', 235, 157, (ctx, w, h) => {
    ctx.fillStyle = '#224697'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#eee5cf'
    ctx.lineWidth = 3
    ctx.strokeRect(4, 4, w - 8, h - 8)
    lettering(ctx, 'Bike Path', w / 2, 41, 191, 36, '#fff3df')
    lettering(ctx, '↑', w / 2, 109, 38, 51, '#fff3df')
  })
  const mark = engraving(signs)
  const hatch = disc(signs)
  const dates = signs.stamp('viaduct-date', 236, 75, (ctx, w, h) => {
    ctx.fillStyle = '#b9afa0'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#797064'
    ctx.lineWidth = 5
    ctx.strokeRect(4, 4, w - 8, h - 8)
    ctx.shadowColor = '#53493c'
    ctx.shadowOffsetY = 3
    ctx.shadowOffsetX = 2
    lettering(ctx, '1883', w / 2, h / 2, 133, 41, '#d8cebb', 500)
  })
  const face = signFrame()
  for (const dir of sides) {
    const place = (s, side, tile, w, l) => {
      const { point } = atStone(s)
      trackMark(tile, (u, t) => point(side + u, 0.013, t), -dir, dir, w, l)
    }
    const end = dir > 0 ? 0 : 640
    for (const d of [8, 133, 302, 477]) {
      const s = end + d * dir
      place(s, -1.06 * dir, icon, 1, 2.35)
      place(s, -2.927 * dir, walk, 1.04, 1.37)
      if (d === 8) place(s - 2.57 * dir, -1.06 * dir, path, 0.935, 1.79)
    }
    place(end + 1.147 * dir, 0.061, hatch, 0.714, 0.714)
    const { point: p, dx, dz } = atStone(end + 0.41 * dir)
    const u = -dir * 4.168
    site.beam(0x384442, p(u, 0.373, dir * 0.111), p(u, 2.965, dir * 0.111), 0.099, 0.099)
    for (const [tile, y, w, h] of [
      [name, 2.695, 1.713, 0.344],
      [blue, 2.172, 0.845, 0.565],
    ]) {
      site.beam(0x5a625a, p(u - w * 0.5, y), p(u + w * 0.5, y), 0.087, h + 0.026)
      face(tile, p(u, y, -0.052 * dir), w, h, -dx * dir, -dz * dir, 0.093)
    }
    const { point: q, dx: a, dz: b } = atStone(dir > 0 ? 10.04 : 604)
    site.beam(0x9c5340, q(4.117 * dir, 0.921, -0.615), q(4.117 * dir, 0.921, 0.615), 0.105, 0.816)
    site.beam(0xcca76a, q(4.05 * dir, 0.559, -0.43), q(4.05 * dir, 0.559, 0.43), 0.09, 0.066)
    face(mark, q(4.058 * dir, 0.934), 1.04, 0.686, -b * dir, a * dir, 0.093)
  }
  for (const [s, dir] of [
    [17.51, 1],
    [17.51, -1],
    [593.26, 1],
  ]) {
    const { point, dx, dz } = atStone(s)
    const u = 4.482 * dir
    site.beam(0xb0a594, point(u, -1.1, -0.88), point(u, -1.1, 0.88), 0.428, 0.622, 1.25)
    face(dates, point(u + 0.221 * dir, -1.084), 1.515, 0.48, dz * dir, -dx * dir, 0.08)
  }
}
