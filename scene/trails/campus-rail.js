import { Vector3 } from 'three'
import { trim } from '../library/craft.js'
import { sides } from '../library/spans.js'
import { eastEnd, westEnd, universityFrame, onCampus, northEdge, walk } from '../geography/campus.js'
import { lettering, signFrame } from './markers.js'
import { stencil, trackMark } from '../library/lanes.js'

const silver = 0xbcbab2,
  pole = 0x827c73
export function globe(site, x, y, t) {
  for (const [a, b, r, col] of [
    [0, 0.188, 0.221, pole],
    [0.182, 0.472, 0.153, silver],
    [0.431, 3.379, 0.086, silver],
    [3.281, 3.448, 0.134, pole],
    [3.413, 3.489, 0.205, 0xa9a49d],
  ])
    site.box(col, x, y + (a + b) * 0.5, t, r, b - a, r, 1.1, 0.059)
  const lens = (i, j) => {
    const a = (i * 2 * Math.PI) / 10,
      b = (j * Math.PI) / 5
    const r = 0.368 * Math.sin(b)
    return [x + Math.cos(a) * r, y + 3.784 - 0.329 * Math.cos(b), t + Math.sin(a) * r]
  }
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 5; j++) {
      const quad = [lens(i, j), lens(i, j + 1), lens(i + 1, j + 1), lens(i + 1, j)]
      const normals = quad.map(([a, b, c]) => new Vector3(a - x, b - y - 3.784, c - t).normalize())
      site.panel(0xfff5de, quad, 1.12, 3.41, 0, normals)
    }
}
export function barrier(works, site) {
  const fine = works.site('Washington Avenue · balusters and globe collars', ...universityFrame)
  for (const sign of sides) {
    const x = (t) => (sign < 0 ? northEdge(t) : 11.22)
    const pt = (t, h, o = 0) => [x(t) + o * sign, walk(t) + h, t]
    const n = 52
    for (let i = 0; i <= n; i++) {
      const t = eastEnd + ((westEnd - eastEnd) * i) / n
      globe(site, x(t), walk(t) + 0.04, t)
      if (i === n) break
      const end = eastEnd + ((westEnd - eastEnd) * (i + 1)) / n
      for (const [h, w, d, col] of [
        [0.175, 0.075, 0.077, pole],
        [1.198, 0.115, 0.113, silver],
        [1.269, 0.129, 0.042, 0xe0d9c8],
      ])
        site.beam(col, pt(t, h), pt(end, h), w, d, 1.13, 0.046)
      site.beam(0xffbe38, pt(t, -0.161, 0.21), pt(end, -0.161, 0.21), 0.105, 0.289, 1, 0.19)
      const m = 52
      for (let j = 1; j < m; j++) {
        const t0 = t + ((end - t) * j) / m
        const thick = j % 13 === 0
        const r = thick ? 0.085 : 0.023
        const set = thick ? site : fine
        set.beam(thick ? pole : silver, pt(t0, thick ? 0.057 : 0.179), pt(t0, 1.176), r, r, 1.05, 0.027)
        if (thick) fine.beam(silver, pt(t0, 0.07), pt(t0, 0.106), 0.162)
      }
    }
  }
  trim(fine, 136)
}
function brand(signs) {
  return signs.stamp('campus-wing', 442, 78, (ctx, w, h) => {
    ctx.fillStyle = '#7f1e30'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#ffcf5c'
    ctx.font = '600 100px Georgia,serif'
    ctx.textBaseline = 'alphabetic'
    ctx.translate(13, 58)
    const text = 'UNIVERSITY of MINNESOTA'
    ctx.scale(416 / ctx.measureText(text).width, 0.54)
    ctx.fillText(text, 0, 0)
  })
}
export function campusMarkings(signs) {
  const label = brand(signs),
    face = signFrame(...universityFrame),
    bike = stencil(signs)
  const disc = signs.stamp('cyclists-only', 166, 127, (ctx, w, h) => {
    ctx.fillStyle = '#285e4c'
    ctx.fillRect(0, 0, w, h)
    ctx.lineWidth = 2
    ctx.strokeStyle = '#fff6da'
    ctx.strokeRect(4, 4, w - 8, h - 8)
    lettering(ctx, 'BIKES AND', 83, 29, 133, 21, '#fff2d3')
    lettering(ctx, 'SCOOTERS', 83, 60, 139, 21, '#fff2d3')
    lettering(ctx, 'ONLY', 83, 96, 98, 27, '#fff2d3')
  })
  const inside = signs.stamp('hall-sign', 256, 52, (ctx, w, h) => {
    ctx.fillStyle = '#831c2b'
    ctx.fillRect(0, 0, w, h)
    lettering(ctx, 'PEDESTRIANS ONLY', 128, 26, 230, 23, '#ffcf52')
  })
  for (const s of sides) {
    const end = s < 0 ? eastEnd : westEnd
    const t = end - 0.67 * s
    face(label, [0, walk(t) + 3.345, t + 0.071 * s], 7.37, 0.785, 0, s, 0.636)
    face(inside, [0, walk(t) + 2.542, t + 0.068 * s], 1.94, 0.395, 0, s, 0.44)
    face(disc, [-4.877, walk(t) + 1.93, t + 0.134 * s], 0.795, 0.611, 0, s, 0.46)
    for (const step of [7.78, 60, 137, 212, 288, 361, 399]) {
      const v = end - s * step,
        x = (northEdge(v) - 4.923) * 0.5 + s * 1.31
      trackMark(bike, (d, t) => onCampus(x + d, v + t, walk(v + t) + 0.011), s, -s, 1.35, 3.338, 0.14)
    }
  }
}
