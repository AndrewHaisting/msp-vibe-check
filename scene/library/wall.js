import { GLASS, PLAIN } from './mason.js'

export function plane(axis, at, outward) {
  const sign = axis === 'z' ? outward : -outward
  return {
    point: axis === 'z' ? (u, y, d) => [u, y, at + outward * d] : (u, y, d) => [at + outward * d, y, u],
    normal: axis === 'z' ? [0, 0, outward] : [outward, 0, 0],
    sign,
  }
}

export function panel(make, site, kind, u0, u1, y0, y1, d, tint, seed, a, b) {
  const p = [site.point(u0, y0, d), site.point(u1, y0, d), site.point(u1, y1, d), site.point(u0, y1, d)]
  make.face(kind, site.sign > 0 ? p : p.reverse(), tint, seed, a, b, site.normal)
}

export function slab(make, site, kind, u0, u1, y0, y1, d0, d1, tint, seed = 0, a = 0, b = 0) {
  const p = site.point(u0, y0, d0), q = site.point(u1, y1, d1)
  make.box(kind, Math.min(p[0], q[0]), Math.max(p[0], q[0]), y0, y1, Math.min(p[2], q[2]), Math.max(p[2], q[2]), tint, seed, a, b)
}

function cuts(low, high, values) {
  return [...new Set([low, ...values.filter(v => v > low && v < high), high])].sort((a, b) => a - b)
}

export function wall(make, site, { from, to, bottom, top, kind, tint, seed = 0, wear = 0, openings = [], depth = .22, inner }) {
  const us = cuts(from, to, openings.flatMap(o => [o.u, o.u + o.w]))
  const ys = cuts(bottom, top, openings.flatMap(o => [o.y, o.y + o.h]))
  for (let j = 0; j < ys.length - 1; j++) {
    let start
    for (let i = 0; i < us.length; i++) {
      const u = (us[i] + us[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2
      const solid = i < us.length - 1 && !openings.some(o => u > o.u && u < o.u + o.w && y > o.y && y < o.y + o.h)
      if (solid) start ??= us[i]
      else if (start !== undefined) {
        panel(make, site, kind, start, us[i], ys[j], ys[j + 1], 0, tint, seed, wear)
        if (inner) {
          const back = { point: site.point, normal: site.normal.map(v => -v), sign: -site.sign }
          panel(make, back, inner.kind, start, us[i], ys[j], ys[j + 1], -depth, inner.tint, seed, wear)
        }
        start = undefined
      }
    }
  }
  for (const o of openings) {
    const deep = o.depth ?? depth
    const lining = o.lining ?? kind, shade = o.liningTint ?? tint
    const back = inner ? -Math.max(depth, deep) : -deep
    slab(make, site, lining, o.u - .001, o.u, o.y, o.y + o.h, back, 0, shade, seed, wear)
    slab(make, site, lining, o.u + o.w, o.u + o.w + .001, o.y, o.y + o.h, back, 0, shade, seed, wear)
    slab(make, site, lining, o.u, o.u + o.w, o.y + o.h, o.y + o.h + .001, back, 0, shade, seed, wear)
    if (inner) slab(make, site, lining, o.u, o.u + o.w, o.y - .012, o.y, back, 0, shade, seed, wear)
    if (!o.open) sash(make, site, o, deep)
  }
}

export function sash(make, site, o, deep) {
  const { u, y, w, h, columns = 1, rows = 1, frame = 0x1b1d1f, bar = .045, edge = .06, room = 0, seed = 0, lit = 0 } = o
  if (o.fill !== undefined) panel(make, site, o.fill, u, u + w, y, y + h, -deep, o.fillTint ?? 0x3a3f42, seed, o.fillWear ?? 0)
  else panel(make, site, GLASS, u, u + w, y, y + h, -deep, o.pane ?? 0x8fa3a8, seed, room, lit)
  const front = -deep + .05, back = -deep - .01
  slab(make, site, PLAIN, u, u + w, y, y + edge, back, front, frame)
  slab(make, site, PLAIN, u, u + w, y + h - edge, y + h, back, front, frame)
  slab(make, site, PLAIN, u, u + edge, y, y + h, back, front, frame)
  slab(make, site, PLAIN, u + w - edge, u + w, y, y + h, back, front, frame)
  for (let i = 1; i < columns; i++) {
    const at = u + w * i / columns
    slab(make, site, PLAIN, at - bar / 2, at + bar / 2, y + edge, y + h - edge, back, front - .012, frame)
  }
  const splits = Array.isArray(rows) ? rows : Array.from({ length: rows - 1 }, (_, i) => (i + 1) / rows)
  for (const split of splits) {
    const at = y + h * split
    slab(make, site, PLAIN, u + edge, u + w - edge, at - bar / 2, at + bar / 2, back, front - .008, frame)
  }
  if (o.sill) slab(make, site, o.sill, u - .08, u + w + .08, y - (o.sillHeight ?? .11), y, -deep, o.sillOut ?? .06, o.sillTint ?? 0xb7b0a2, seed, 30)
  if (o.lintel) slab(make, site, o.lintel, u - .12, u + w + .12, y + h, y + h + (o.lintelHeight ?? .2), -.02, .012, o.lintelTint ?? 0xb7b0a2, seed, 20)
}

export function segmentalArch(make, site, { u, y, w, h, seed, depth = .22 }, kind, tint, rise = .14, band = .21) {
  const count = 11
  const point = (t, lift, d) => site.point(u + w * t, y + h + lift - rise * (2 * t - 1) ** 2, d)
  const face = (points, color, index) =>
    make.face(kind, site.sign > 0 ? points : points.reverse(), color, index, 42, 0, site.normal)
  for (let i = 0; i < count; i++) {
    const a = i / count, b = (i + 1) / count
    face([point(a, 0, .005), point(b, 0, .005), point(b, band, .005), point(a, band, .005)], tint, seed + i)
    make.face(kind, [point(a, 0, .005), point(a, 0, -depth), point(b, 0, -depth), point(b, 0, .005)],
      tint, seed, 55, 0, [0, -1, 0])
  }
}
