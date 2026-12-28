import { orient } from './craft.js'
import { project } from '../geography/alignment.js'
import { rectangle } from './profiles.js'

export const both = [-1, 1]
export const iron = 0x32403b,
  patio = 0x41504a,
  ink = 0x21302f,
  stone = 0xb9a084,
  cream = 0xe1ceb0,
  sill = 0xc8b797

const southPark = [171, -117]
export function facade(make, [x, z, dx, dz], range = 0) {
  const [u, v] = southPark
  return orient(make.sections({ survey: southPark, range }), x - u, z - v, dx, dz)
}

export function clear(landscape, frame, l, r, z, radius) {
  const grid = project(frame)
  const at = (u) => {
    const [x, z0] = grid.forward(u, z)
    return { x, z: z0 }
  }
  landscape.clear(at(l), at(r), radius)
}
export function light(frame, landscape, u, v, k = 1) {
  const [x, z] = project(frame).forward(u, v)
  landscape.pool(x, z, k)
}
export function clipped(site, map, x, y, w, h, tint, glow = 0.15, style = -2) {
  rectangle(site, map, tint, x, y, w, h, 0.058, 0.815, glow, style)
}
export function opening(site, fine, map, x, y, w, h, cast, glow = 0, door = false) {
  const b = y - h / 2
  const corners = (v, l) => map(x + v, b + l, 0.173)
  clipped(site, map, x, y, w, h, 0x645e54, glow, door ? -6 : -2)
  for (const s of both)
    site.beam(cast, corners((s * w) / 2, -0.033), corners((s * w) / 2, h + 0.065), 0.158, 0.104)
  fine.beam(cast, corners(-w / 2, h * 0.503), corners(w / 2, h * 0.503), 0.067, 0.042)
  site.beam(sill, corners(-w * 0.57, 0), corners(w * 0.57, 0), 0.38, 0.115)
  site.beam(cast, corners(-w * 0.57, h + 0.056), corners(w * 0.57, h + 0.056), 0.22, 0.145)
}
export function round(site, fine, map, x, y, r, cast, glow) {
  const c = map(x, y, 0.112)
  let a
  for (let i = 0; i <= 9; i++) {
    const phi = (Math.PI * i) / 9
    const edge = map(x + r * Math.cos(phi), y + r * Math.sin(phi), 0.141)
    if (i) {
      site.panel(0x514c41, [c, a, edge], 0.682, glow)
      fine.beam(cast, a, edge, 0.135, 0.092)
      if (i % 2) fine.beam(cast, c, edge, 0.054)
    }
    a = edge
  }
}
