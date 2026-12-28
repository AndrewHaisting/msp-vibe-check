import { lettering, signFrame } from './markers.js'
import { seedRandom } from '../model.js'
import { universityFrame, walk } from '../geography/campus.js'

const themes = [
  ['#293049', '#66bdbc', '#ffca7a', '#f6715e', '#f3ebd1'],
  ['#ffb646', '#79213a', '#de595b', '#2c3756', '#356666'],
  ['#831931', '#efca54', '#dc5739', '#ffcfa2', '#fff5dd'],
  ['#134333', '#ff975d', '#97cca2', '#2f8c86', '#fcfbc9'],
  ['#28498b', '#77d4d5', '#fa7752', '#ea9ab9', '#ffefac'],
  ['#f5e4d3', '#b03750', '#e59239', '#472d55', '#253747'],
  ['#242424', '#ef595e', '#fbb245', '#64aba6', '#eee9d4'],
  ['#5b337e', '#f4a1b4', '#ed824e', '#528cb2', '#f9e19b'],
  ['#c1d9cb', '#cf3a3e', '#438688', '#eb9748', '#1c4e4c'],
  ['#f3e159', '#f53a58', '#1c8b91', '#f47b2e', '#381f29'],
  ['#c45743', '#141d32', '#e7ac5d', '#f7dd8c', '#f5f5db'],
  ['#71d4da', '#d94931', '#f68544', '#9672b7', '#173f6b'],
]
const names = [
  ['night skies', 'astronomy', 'space lab', 'telescope club'],
  ['canoe crew', 'river days', 'paddle club', 'upstream'],
  ['bloom', 'garden club', 'plant science', 'urban roots'],
  ['photo co-op', 'dark room', 'the lens', 'film club'],
  ['marathon', 'run together', 'trail runners', 'track club'],
  ['design lab', 'art club', 'makers', 'textiles'],
  ['gopher reads', 'libraries', 'book club', 'read with us'],
  ['sound lab', 'radio club', 'vinyl club', 'music society'],
  ['alpine club', 'climb on', 'nordic ski', 'outdoors'],
  ['bridge club', 'twin cities', 'architecture', 'city sketches'],
  ['dragonflies', 'biology', 'ecology', 'entomology'],
  ['robotics', 'engineers', 'coding club', 'machine lab'],
  ['bikes at the U', 'cycle club', 'on wheels', 'ride mpls'],
  ['art history', 'pottery', 'ceramics', 'ceramics club'],
  ['stage left', 'drama club', 'theater', 'improv night'],
  ['solar club', 'clean energy', 'sun team', 'power lab'],
]

function paint(ctx, w, h, n) {
  const rand = seedRandom(n * 133 + 27)
  const motif = n % names.length
  const [bg, red, accent, green, ink] = themes[Math.floor(rand() * themes.length)]
  const color = [ink, red, accent, green]
  const type = names[motif][Math.floor(n / names.length) % 4].toUpperCase()
  const rect = (x, y, a, b, c) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, a, b)
  }
  function circle(x, y, r, c, d = r, angle = 0) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.ellipse(x, y, r, d, angle, 0, Math.PI * 2)
    ctx.fill()
  }
  function path(col, width, ...pts) {
    ctx.beginPath()
    for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1])
    if (width) {
      ctx.strokeStyle = col
      ctx.lineWidth = width
      ctx.stroke()
    } else {
      ctx.fillStyle = col
      ctx.fill()
    }
  }
  ctx.scale(w / 160, h / 120)
  rect(0, 0, 160, 120, bg)
  const top = rand() < 0.45
  ctx.save()
  ctx.translate(80, top ? 73 : 46)
  const a = rand() * 0.18 - 0.09
  ctx.rotate(a)
  for (let i = 0; i < 37; i++) {
    const x = rand() * 158 - 79,
      y = rand() * 77 - 38
    circle(x, y, 0.6 + rand() * 1.25, color[i % 4])
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  switch (motif) {
    case 0:
      circle(0, 0, 33, red)
      circle(0, 0, 22, accent)
      circle(0, 0, 61, ink, 3, -0.32)
      circle(-42, -24, 6, green)
      break
    case 1:
      circle(19, -9, 24, accent)
      for (let j = 0; j < 4; j++)
        for (let i = -4; i <= 4; i++) circle(i * 19, j * 5 + 17, 11, j % 2 ? green : ink, 2)
      path(red, 0, -57, -13, -45, -2, 38, -2, 63, -12, 47, 12, -34, 11)
      path(ink, 4, -5, -33, 21, 19)
      path(ink, 9, 18, 13, 28, 28)
      break
    case 2:
      for (let i = -1; i <= 1; i++) {
        ctx.save()
        ctx.translate(i * 41, Math.abs(i) * 10 - 7)
        path(green, 5, 0, 0, 3, 32)
        circle(10, 19, 11, green, 4, -0.63)
        for (let j = 0; j < 7; j++) {
          ctx.rotate((2 * Math.PI) / 7)
          circle(0, -13, 7, i ? accent : red, 10)
        }
        circle(0, 0, 8, ink)
        ctx.restore()
      }
      break
    case 3:
      rect(-42, -23, 84, 49, accent)
      rect(-37, -29, 19, 5, red)
      rect(-28, -10, 65, 32, red)
      rect(-24, -32, 40, 15, accent)
      for (const [r, c] of [
        [29, green],
        [23, ink],
        [19, bg],
        [13, green],
      ])
        circle(4, 3, r, c)
      circle(10, -3, 5, ink)
      break
    case 4:
      for (const i of [-1, 0, 1]) {
        const x = i * 43,
          c = i === 0 ? ink : i < 0 ? red : accent
        circle(x + 8, -27, 7, c)
        path(c, 6, x - 22, -5, x - 7, -17, x + 5, -14, x + 18, -2, x + 25, -9)
        path(c, 11, x + 4, -14, x - 5, 5)
        path(c, 7, x - 30, 4, x - 13, 20, x - 5, 5, x + 13, 9, x + 6, 29)
      }
      break
    case 5:
      for (let x = -3; x < 3; x++)
        for (let y = -2; y < 2; y++) {
          const u = x * 19,
            v = y * 19,
            c = color[Math.floor(rand() * 4)]
          path(c, 0, u, v, u + 18, v, u + 18, v + 18)
          path(color[(x + y + 7) % 4], 0, u, v, u + 18, v + 18, u, v + 18)
        }
      break
    case 6:
      for (let j = 0; j < 4; j++) {
        ctx.rotate(rand() * 0.21 - 0.105)
        const v = 18 - j * 16
        rect(-45, v, 90 - j * 4, 14, color[j])
        rect(-41, v + 3, 81 - j * 4, 8, bg)
        path(ink, 1.5, -32, v + 7, 29, v + 7)
      }
      path(red, 0, 12, -33, 12, -5, 19, -10, 24, -5, 24, -33)
      break
    case 7:
      for (let j = -9; j <= 9; j++) {
        const r = 6 + 28 * rand()
        rect(j * 8 - 1, -r, 3, 2 * r, j % 2 ? red : accent)
      }
      for (const [r, c] of [
        [36, ink],
        [34, green],
        [28, bg],
        [15, accent],
        [4, bg],
      ])
        circle(0, 0, r, c)
      break
    case 8:
      circle(32, -17, 16, accent)
      for (let i = -1; i <= 1; i++) {
        const x = 31 * i,
          y = i ? -12 : -33
        path(i === 0 ? green : red, 0, x - 44, 30, x, y, x + 40, 30)
        path(ink, 0, x - 15, y + 22, x, y, x + 15, y + 23, x, y + 16, x - 5, y + 26)
      }
      break
    case 9:
      for (let i = 0; i < 9; i++) {
        const x = i * 15 - 68,
          y = 14 - rand() * 42
        rect(x, y, 14, 29 - y, color[i % 3])
        for (let j = y + 4; j < 20; j += 7) rect(x + 3, j, 7, 3, bg)
      }
      path(ink, 6, -72, 9, 72, 9)
      for (let i = -2; i < 3; i++) circle(28 * i, 29, 11, bg, 14)
      break
    case 10:
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          circle(i * 26, j * 14, 27, j < 0 ? accent : red, 9, i * j * 0.5)
          circle(i * 31, j * 16, 9, green, 4, i * j * 0.5)
        }
      circle(0, 2, 5, ink, 31)
      circle(0, -24, 7, ink)
      break
    case 11:
      path(ink, 4, 0, -23, 2, -35)
      circle(2, -35, 5, red)
      rect(-34, -23, 68, 51, ink)
      rect(-30, -19, 60, 43, green)
      for (const i of [-1, 1]) {
        circle(i * 13, -6, 9, accent)
        circle(i * 13, -6, 4, bg)
        rect(i * 39 - 4, -11, 8, 22, red)
      }
      path(ink, 4, -14, 11, 0, 17, 16, 11)
      break
    case 12:
      for (const x of [-32, 32]) {
        circle(x, 10, 21, ink)
        circle(x, 10, 17, bg)
      }
      path(red, 5, -32, 10, -14, -16, 0, 10, -32, 10)
      path(accent, 5, 0, 10, 19, -16, -14, -16, -17, -24)
      path(red, 5, 32, 10, 17, -27, 29, -27)
      path(ink, 5, -25, -24, -10, -24)
      break
    case 13:
      circle(0, 5, 29, red)
      rect(-14, -24, 28, 31, red)
      rect(-18, -29, 36, 8, accent)
      for (let i = 0; i < 5; i++) path(i === 2 ? ink : accent, 4, -22, i * 5 - 6, 22, i * 5 - 6)
      break
    case 14:
      for (const i of [-1, 1]) {
        ctx.save()
        ctx.translate(i * 24, i * 5)
        ctx.rotate(0.4 * i)
        circle(0, 0, 23, i < 0 ? red : accent, 31)
        for (const j of [-1, 1]) circle(j * 10, -6, 6, bg, 3)
        path(bg, 4, -11, 10, 0, 10 + i * 6, 11, 10)
        ctx.restore()
      }
      break
    case 15:
      circle(0, 0, 22, accent)
      for (let j = 0; j < 16; j++) {
        ctx.rotate(Math.PI / 8)
        path(j % 2 ? red : ink, 5, 0, -25, 0, -34)
      }
      break
  }
  ctx.restore()
  const y = top ? 17 : 103,
    flip = rand() > 0.6
  if (flip) rect(3, y - 14, 154, 28, ink)
  lettering(
    ctx,
    type,
    80,
    y,
    Math.min(143, type.length * (9 + rand() * 6)),
    15 + rand() * 5,
    flip ? bg : ink,
    rand() > 0.48 ? 900 : 700,
  )
  ctx.globalAlpha = 0.084
  for (let i = 0; i < 93; i++)
    rect(rand() * 160, rand() * 120, rand() * 28, 0.35 + rand() * 1.35, color[i % 4])
}

export function campusArt(signs) {
  if (!signs) return () => {}
  const face = signFrame(...universityFrame)
  const gold = '#ffcf44',
    red = '#882134'
  const letters = signs.stamp('umn-word', 226, 106, (ctx, w, h) => {
    ctx.fillStyle = red
    ctx.fillRect(0, 0, w, h)
    lettering(ctx, 'UNIVERSITY', w / 2, 32, 203, 26, gold, 600)
    lettering(ctx, 'of MINNESOTA', w / 2, 72, 208, 27, gold, 600)
  })
  const emblem = signs.stamp('umn-letter', 125, 86, (ctx, w, h) => {
    ctx.fillStyle = red
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = gold
    ctx.lineWidth = 14
    ctx.lineJoin = 'bevel'
    ctx.beginPath()
    for (const [x, y] of [
      [17, 71],
      [39, 17],
      [62, 56],
      [85, 17],
      [108, 71],
    ])
      ctx.lineTo(x, y)
    ctx.stroke()
    ctx.fillStyle = gold
    for (const x of [17, 108]) ctx.fillRect(x - 13, 65, 26, 12)
    for (const x of [39, 85]) ctx.fillRect(x - 15, 9, 30, 14)
  })
  const bar = signs.stamp('umn-bar', 24, 12, (ctx, w, h) => {
    ctx.fillStyle = gold
    ctx.fillRect(0, 0, w, h)
  })
  return (u, t, i, side, width) => {
    const h = walk(t) + 0.606
    const n = (i * 83 + (side < 0 ? 47 : 0) + Math.floor(i / 172) * 13) % 172
    const painting = signs.stamp('paint' + n, 152, 114, (ctx, w, h) => paint(ctx, w, h, n))
    face(painting, [u - side * 0.078, h, t], width - 0.045, 0.906, -side, 0, 0.36)
    const symbol = i % 4 === 0 ? emblem : i % 4 === 2 ? letters : bar
    const w = symbol === bar ? width - 0.124 : symbol === letters ? 1.062 : 0.766
    face(symbol, [u + side * 0.085, h, t], w, symbol === bar ? 0.112 : 0.484, side, 0, 0.28)
  }
}
