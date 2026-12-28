import { definePlace } from '../define.mjs'
import * as M from '../../library/mason.js'
import { plane, wall, slab, segmentalArch } from '../../library/wall.js'
import { landing, signs, escape } from './front.js'
import { approach, lane, garden } from './avenue.js'
import { terrace } from './terrace.js'

const buff = 0xc5ab76,
  honey = 0xb09362,
  coal = 0x252328
const front = plane('z', 0, 1)
const bays = 38.45 / 8

function facade(make, site, from, to, count, lower = []) {
  const pitch = (to - from) / count
  const upper = []
  for (let i = 0; i < count; i++) {
    const u = from + pitch * (i + 0.5)
    for (let k = 0; k < 3; k++) {
      upper.push({
        u: u - 0.59,
        y: 15.88 + k * 3.17,
        w: 1.18,
        h: 2.13,
        seed: i * 7 + k,
        lit: (7 * i + 5 * k) % 11 < 4 ? 65 : 0,
        room: 1,
        sill: M.STONE,
        rows: [0.49],
        frame: coal,
        edge: 0.069,
      })
    }
  }
  wall(make, site, {
    from,
    to,
    bottom: 8.4,
    top: 25.56,
    kind: M.BRICK,
    tint: buff,
    wear: 50,
    openings: [...lower, ...upper],
  })
  for (const o of upper) segmentalArch(make, site, o, M.BRICK, honey)
  slab(make, site, M.STONE, from, to, 25.56, 25.72, -0.32, 0.063, 0x928877, 7, 43)
  slab(make, site, M.BRICK, from, to, 24.94, 25.16, -0.04, 0.065, honey, 6, 45)
  slab(make, site, M.BRICK, from, to, 25.21, 25.49, -0.04, 0.12, buff, 11, 51)
  slab(make, site, M.STONE, from, to, 9.04, 9.81, -0.14, 0.035, 0x847568, 3, 74)
}

function textile({ make }) {
  const windows = []
  for (let i = 1; i < 8; i++) {
    const x = -bays * (i + 0.5)
    windows.push({
      u: x - 1.66,
      y: i > 2 ? 11.2 : 11.84,
      w: 3.32,
      h: i > 2 ? 3.32 : 2.68,
      columns: i > 2 ? 4 : 2,
      rows: i > 2 ? 4 : 1,
      frame: coal,
      room: 1,
      lit: 87,
      sill: M.STONE,
      seed: i,
    })
    if (i < 3) windows.push({ u: x - 1.63, y: 9.97, w: 3.26, h: 0.72, columns: 3, seed: 44 + i, sill: M.STONE })
  }
  const door = {
    u: -3.97,
    y: 11.2,
    w: 1.24,
    h: 3.03,
    rows: [0.12, 0.76],
    frame: coal,
    room: 1,
    lit: 94,
    seed: 91,
    edge: 0.093,
  }
  facade(make, front, -38.45, 0, 16, [...windows, door])
  segmentalArch(make, front, door, M.BRICK, honey)
  for (let i = 1; i < 8; i++) {
    const x = -bays * i
    make.box(M.BRICK, x - 0.49, x + 0.49, 9.69, 11.19, -0.03, 0.26, 0x937557, i, 88)
    make.box(M.STEEL, x - 0.53, x + 0.53, 11.19, 11.27, -0.02, 0.31, 0x99392d, i, 76)
    make.box(M.BRICK, x - 0.23, x + 0.23, 15.14, 25, -0.01, 0.086, buff, 14, 55)
  }
  for (const [from, to, x, count] of [
    [-39, -26, 0, 5],
    [-26, -15, -1.15, 4],
    [-15, 0, 0, 6],
    [-48, -39, -9.4, 3],
  ])
    facade(
      make,
      plane('x', x, 1),
      from,
      to,
      count,
      Array.from({ length: count }, (_, i) => ({
        u: from + ((to - from) * (i + 0.5)) / count - 0.64,
        y: 11.72,
        w: 1.28,
        h: 2.48,
        rows: 2,
        sill: M.STONE,
        seed: i,
        room: 1,
        lit: 45,
      })),
    )
  for (const [x, u, z, direction] of [
    [-1.15, 0, -15, -1],
    [-1.15, 0, -26, 1],
    [-9.4, 0, -39, -1],
    [-38.45, -9.4, -48, -1],
  ])
    facade(make, plane('z', z, direction), x, u, u - x < 2 ? 0 : Math.round((u - x) / 3))
  make.box(M.BRICK, -38.45, -38.25, 8.4, 25.58, -48, 0, honey, 27, 68)
  for (const [x, z, end] of [
    [0, -15, 0],
    [-1.15, -26, -15],
    [0, -39, -26],
    [-9.4, -48, -39],
  ]) {
    make.box(M.MEMBRANE, -38.42, x - 0.035, 25.34, 25.52, z, end, 0x857f73, 37, 40)
  }
  for (let i = 0; i < 6; i++) {
    const x = -7 - 11 * (i % 3),
      z = i < 3 ? -11 : -34
    make.box(M.STEEL, x, x + 2.4, 25.5, 26.61, z, z + 1.67, 0xa8a297, i, 51)
    for (const u of [0.62, 1.78]) make.drum(M.MESH, x + u, 26.61, 26.68, z + 0.8, 0.48, coal, 16)
  }
}

const lot = [-38.55, -48.1, 14.5, 30]
export const site = definePlace(
  {
    id: 'miller',
    origin: [283.8, -1654.9],
    heading: 1.02681,
    floor: 9.7,
    ground: (x, z) => (z >= 0 && z < 14.4 ? 9.8 : 9.69),
    shadowArea: [-41, -50, 17, 32],
    coverage: lot,
    surround: lot,
  },
  { skin: [approach, textile, landing, signs, escape, terrace], paint: [lane], foliage: [garden] },
)
