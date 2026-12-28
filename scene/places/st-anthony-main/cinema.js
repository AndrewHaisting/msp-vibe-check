import { lettering as ink, signFrame } from '../../library/ink.js'
import { mainFrame, mainPoint } from '../../geography/main-street.js'
import { plane, rectangle } from '../../library/profiles.js'
import { lettering } from '../../library/type.js'

const silver = 0xada298,
  black = 0x241f1e,
  cream = 0xffe7ba,
  bay = -202.72
const face = signFrame(...mainFrame)
function poster(signs, i) {
  return signs.stamp('river-poster-' + i, 176, 258, (ctx, w, h) => {
    const [sky, body, inkColor, word, sub] = [
      ['#f3a054', '#93221e', '#fff8c9', 'REEL', 'SUMMER SERIES'],
      ['#075060', '#082837', '#96e1d5', 'NOIR', 'LATE NIGHTS'],
      ['#396bb0', '#3e1470', '#fff8dd', 'SHORTS', 'LOCAL VOICES'],
      ['#ede0b2', '#161b2a', '#ee4233', 'MPLS', 'FILM FESTIVAL'],
    ][i]
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = inkColor
    ctx.beginPath()
    ctx.arc(62 + i * 19, 85 - i * 5, 47, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = body
    ctx.fillRect(0, 124, w, h)
    for (let j = 0; j < 21; j++) {
      const dz = 16 + 37 * Math.sin(j * 3.62 + 3 * i)
      ctx.fillRect(j * 9, 126 - dz, 11, dz + 4)
    }
    for (let j = 0; j < 7; j++) {
      ctx.fillStyle = j % 2 ? sky : inkColor
      ctx.fillRect((j * 47.8) % 99, 131 + j * 4, 21 + 12 * Math.sin(j), 2)
    }
    ink(ctx, word, 88, 191, 150, 42, inkColor, 900)
    ink(ctx, sub, 88, 235, 146, 11, inkColor)
    ink(ctx, 'THE MAIN CINEMA', 88, 16, 125, 8, body)
  })
}

function marquee(site, fine, signs, landscape) {
  const strips = signs.stamp('cinema-bill', 440, 280, (ctx, w, h) => {
    ctx.fillStyle = '#f9f0dc'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#8c867b'
    for (let i = 0; i < 6; i++) ctx.fillRect(0, 19 + i * 48, w, 2)
    ;['WORLD CINEMA', 'INDEPENDENT FILM', 'LOCAL SHORTS', 'FESTIVALS', 'MSP FILM'].forEach((text, i) =>
      ink(ctx, text, w / 2, 42 + i * 48, text.length * 19, 32, '#1e2431', 900),
    )
  })
  const header = signs.stamp('cinema-header', 248, 276, (ctx, w, h) => {
    ctx.fillStyle = '#12161c'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#fffcec'
    ctx.lineWidth = 3
    ctx.strokeRect(11, 12, w - 22, h - 24)
    for (const [word, y, span, size] of [
      ['MSP', 55, 73, 26],
      ['FILM', 87, 82, 20],
      ['THE MAIN', 157, 199, 37],
      ['CINEMA', 217, 195, 38],
    ])
      ink(ctx, word, w / 2, y, span, size, '#fff9ed', 900)
  })
  const entry = plane(bay, 2.41, 0, 1)
  site.box(black, bay, 5.68, 0.74, 6.28, 3.66, 3.34)
  for (let i = -2; i <= 2; i++) {
    const u = i * 1.205
    const glass = Math.abs(i) === 2 ? 0x39404b : 0x805638
    rectangle(site, entry, glass, u, 5.81, 1.07, 3.01, 0.06, 0.79, 0.22, -6)
    for (const d of [-0.567, 0.567]) fine.box(silver, bay + u + d, 5.8, 2.54, 0.087, 3.52, 0.139)
    for (const y of [4.26, 5.36, 6.81]) fine.box(silver, bay + u, y, 2.54, 1.15, 0.103, 0.131)
    if (Math.abs(i) < 2) fine.box(cream, bay + u + 0.33, 5.29, 2.68, 0.04, 0.57, 0.06)
  }
  const edge = [
    [-3.6, -0.78],
    [-3.6, 1.98],
    [-1.51, 4.29],
    [1.51, 4.29],
    [3.6, 1.98],
    [3.6, -0.78],
  ]
  for (let i = 1; i < edge.length; i++) {
    const [l, a] = edge[i - 1],
      [r, b] = edge[i],
      w = Math.hypot(r - l, b - a),
      x = bay + (l + r) * 0.5,
      z = (a + b) * 0.5
    const nx = (a - b) / w,
      nz = (r - l) / w
    const map = plane(x, z, nx, nz)
    const center = i === 3
    const height = 2.75
    site.beam(
      center ? black : 0xece0c9,
      map(-w / 2, 8.49),
      map(w / 2, 8.49),
      0.22,
      height,
      0.97,
      center ? 0.06 : 0.88,
    )
    for (const y of [7.04, 7.21, 9.93]) site.beam(black, map(-w * 0.52, y), map(w * 0.52, y), 0.35, 0.122)
    face(center ? header : strips, map(0, 8.54, 0.134), w - 0.09, height - 0.19, nx, nz, center ? 1.21 : 0.72)
    const n = Math.ceil(w / 0.162)
    for (let j = 0; j < n; j++) fine.lamp(...map((j / n - 0.5) * w, 7.04, 0.205), 0xffca79, 0.078, 5.1)
    for (const y of [7.14, 9.86]) site.panel(black, [[bay, y, -0.54], map(-w * 0.5, y), map(w * 0.5, y)])
  }
  site.box(black, bay, 7.13, 0.86, 6.28, 0.2, 3.85)
  site.box(black, bay, 9.78, 0.86, 6.34, 0.2, 3.85)
  for (const y of [7.09, 9.88])
    for (let j = 0; j < 12; j++) {
      const width = 3.14 + (3.15 * j) / 12
      site.box(y > 8 ? 0x605b59 : black, bay, y, 4.18 - j * 0.19, width, 0.111, 0.21)
    }
  for (let j = -4; j <= 4; j++)
    for (let i = 0; i <= 3; i++) fine.lamp(bay + j * 0.576, 6.984, 1.27 + 0.589 * i, 0xffe0a4, 0.086, 3.27)
  site.box(0x343437, bay, 12.96, 1.32, 0.26, 6.53, 1.56)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      lettering(
        site,
        plane(bay + 0.17 * d, 1.32, d, 0),
        'MAIN'[i],
        15.23 - i * 1.54,
        1.19,
        1.32,
        0xf72c18,
        4.7,
        0.093,
      )
    for (const y of [10.55, 13.28]) site.box(black, bay + d * 0.1, y, -0.28, 0.12, 0.156, 2.13)
  }
  const p = mainPoint(bay, 4.29)
  landscape.pool(p.x, p.z, 1.06)
  landscape.shade(p.x, p.z, 3.08, 0.57)
}

export function cinema(site, fine, signs, landscape, { block, cap, windows, flank }) {
  const brick = 0x964431
  block(-250.71, -196.4, -16.6, -0.81, 1.4, 13.67, brick, 0.117)
  cap(-250.71, -196.4, -16.6, -0.81, 13.67, 0x566849, 0x543831)
  block(-196.41, -182.5, -16.47, -9.52, 1.4, 14.71, 0x755341, 0.125)
  block(-250.6, -206.37, -0.86, 2.48, 1.4, 8.31, 0x463b38, 0.135)
  flank(-250.71, -16.55, -1, -1, 7.58, 4, 2, 3.88)
  windows(plane(-225, -0.81, 0, 1), 39, 10.74, 15, 1, 3.91, { width: 0.45, height: 0.76, lit: 0.15 })
  for (const y of [8.23, 13.05, 13.53]) site.box(0x763d32, -225.24, y, -0.72, 51.12, 0.224, 0.54)
  site.box(0x8a7567, -228.14, 8.2, 2.54, 44.68, 0.124, 0.62)
  site.beam(0x817b76, [-228.5, 8.62, -0.84], [-228.5, 8.09, 2.83], 44.58, 0.156)
  const storefront = plane(-228.49, 2.48, 0, 1)
  for (let i = 0; i < 22; i++) {
    const u = (i - 10.5) * 1.977
    rectangle(site, storefront, 0x4b575b, u, 6.63, 1.89, 2.65, 0.072, 0.65, 0.094, -6)
    fine.box(silver, u - 229.46, 6.58, 2.602, 0.079, 2.78, 0.132)
    fine.box(silver, u - 228.49, 7.32, 2.602, 1.94, 0.065, 0.132)
    if (i % 3 !== 0) {
      fine.box(0x201e22, u - 228.49, 6.41, 2.621, 1.32, 1.88, 0.072)
      face(poster(signs, i % 4), [u - 228.49, 6.41, 2.686], 1.17, 1.75, 0, 1, 0.4)
    }
  }
  for (const h of [4.39, 5.26, 7.94]) site.box(silver, -228.59, h, 2.55, 44.04, 0.075, 0.183)
  block(-206.39, -198.94, -3.44, -0.67, 9.41, 13.79, 0xb7aba2, 0)
  for (let j = 0; j < 10; j++)
    for (let i = 0; i < 18; i++) {
      const x = -206.17 + i * 0.399
      fine.box(
        i < 5 || i > 12 ? 0xa7b6af : 0x516872,
        x,
        10.07 + j * 0.369,
        -0.59,
        0.36,
        0.329,
        0.171,
        1,
        (i + j) % 3 === 0 ? 0.12 : 0.07,
      )
    }
  marquee(site, fine, signs, landscape)
}
