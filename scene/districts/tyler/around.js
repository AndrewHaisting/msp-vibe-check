import data from './around.json' with { type: 'json' }
import { ring, ringHeight } from '../../tyler/ring.js'
import { M } from './tyler-kit.js'
import { random } from './plants.js'

const edge = { left: -200, right: 120, top: -160, bottom: 136 }
const modeled = (x, z) => x > edge.left && x < edge.right && z > edge.top && z < edge.bottom
const houseTints = [0xd9d5c8, 0xc9c2ae, 0xb7bfb4, 0xa3adb5, 0xd8c9a4, 0x9d8f7c, 0xe2dfd6, 0x8f9a8a, 0xb99f86, 0x7f8c97]
const roofTints = [0x4d4a47, 0x5b5148, 0x3f4144, 0x665a4e, 0x54403a]
const blockTints = [0x8c5a43, 0xa78a68, 0x9a948a, 0x7a4a39, 0xb6a98f, 0x8a7a66]
const crownTints = [0x46552f, 0x515e33, 0x3e4e2b, 0x5c6539, 0x42542c, 0x4e5d35]
const pairs = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] / 10, flat[i * 2 + 1] / 10])
const center = path => path.reduce(([a, b], [x, z]) => [a + x / path.length, b + z / path.length], [0, 0])

export const sectors = 8
const sectorOf = (x, z) => Math.floor((Math.atan2(z + 20, x + 30) / Math.PI / 2 + 1) * sectors) % sectors
const bySector = (list, spot) => {
  const groups = Array.from({ length: sectors }, () => [])
  for (const item of list) groups[sectorOf(...spot(item))].push(item)
  return groups
}
const buildings = bySector(data.buildings.map(([base, eave, ridge, id, outline]) => ({ base: base / 10, eave: eave / 10, ridge: ridge / 10, id, path: pairs(outline) })), b => center(b.path))
const trees = bySector(data.trees.map(([x, z, height]) => [x / 10, z / 10, height / 10]).filter(([x, z]) => !modeled(x, z)), tree => tree)

function clip(polygon, axis, limit, keepAbove) {
  const out = []
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length]
    const inA = keepAbove ? a[axis] >= limit : a[axis] <= limit, inB = keepAbove ? b[axis] >= limit : b[axis] <= limit
    if (inA) out.push(a)
    if (inA !== inB) {
      const t = (limit - a[axis]) / (b[axis] - a[axis])
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out
}

function drape(make, polygon, kind, tint, lift, seed, wear) {
  const xs = polygon.map(p => p[0]), zs = polygon.map(p => p[1])
  const cell = (v, origin) => Math.floor((v - origin) / ring.step)
  for (let i = cell(Math.min(...xs), ring.left); i <= cell(Math.max(...xs), ring.left); i++) {
    for (let j = cell(Math.min(...zs), ring.top); j <= cell(Math.max(...zs), ring.top); j++) {
      const x = ring.left + i * ring.step, z = ring.top + j * ring.step
      if (modeled(x + ring.step / 2, z + ring.step / 2)) continue
      let piece = polygon
      for (const [axis, limit, above] of [[0, x, true], [0, x + ring.step, false], [1, z, true], [1, z + ring.step, false]]) {
        piece = clip(piece, axis, limit, above)
        if (piece.length < 3) break
      }
      if (piece.length < 3) continue
      make.face(kind, piece.map(([u, v]) => [u, ringHeight(u, v) + lift, v]), tint, seed, wear, 0, [0, 1, 0])
    }
  }
}

export function* yards({ make }) {
  const cells = []
  for (let j = 0; j < ring.rows - 1; j++) for (let i = 0; i < ring.columns - 1; i++) cells.push([ring.left + i * ring.step, ring.top + j * ring.step])
  for (const [x, z] of cells) {
    if (modeled(x + ring.step / 2, z + ring.step / 2)) continue
    const at = (u, v) => [u, ringHeight(u, v), v]
    const u = x + ring.step, v = z + ring.step
    make.face(M.TURF, [at(x, v), at(u, v), at(u, z), at(x, z)], 0x6f7448, 9, 0, 0, [0, 1, 0])
    if (x === ring.left) yield
  }
}

function strip(make, path, offset, width, kind, tint, lift, seed, wear) {
  for (let i = 0; i < path.length - 1; i++) {
    const [x0, z0] = path[i], [x1, z1] = path[i + 1]
    const length = Math.hypot(x1 - x0, z1 - z0)
    if (length < .1) continue
    const nx = -(z1 - z0) / length, nz = (x1 - x0) / length
    const ux = (x1 - x0) / length * width * .25, uz = (z1 - z0) / length * width * .25
    const corner = (x, z, side, along) => [x + nx * (offset + side * width / 2) + ux * along, z + nz * (offset + side * width / 2) + uz * along]
    drape(make, [corner(x0, z0, -1, -1), corner(x0, z0, 1, -1), corner(x1, z1, 1, 1), corner(x1, z1, -1, 1)], kind, tint, lift, seed, wear)
  }
}

export function* streets({ make }, { triangulate }) {
  const roads = data.roads.map(([width, flat]) => ({ width, path: pairs(flat) }))
  for (const { width, path } of roads) if (width === 9) for (const side of [-1, 1]) {
    strip(make, path, side * (width / 2 + 2.6), 1.6, M.CONCRETE, 0xaaa394, .05, 7, 40)
  }
  for (const flat of data.lots) {
    const path = pairs(flat)
    yield
    for (const triangle of triangulate(path)) drape(make, triangle.map(i => path[i]), M.ASPHALT, 0x78736a, .07, 11, 70)
  }
  for (const { width, path } of roads) {
    yield
    if (width > 8) strip(make, path, 0, width + .7, M.CONCRETE, 0x9a9384, .08, 4, 50)
    strip(make, path, 0, width, M.ASPHALT, width > 8 ? 0x736e66 : 0x7f786c, .1, 3, 70)
  }
}

function glazing(make, a, b, normal, bottom, top, id, house) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  const storey = house ? 2.75 : 3.7, storeys = Math.max(1, Math.round((top - bottom) / storey))
  const bays = Math.floor(length / (house ? 3.1 : 5.2))
  if (!bays || top - bottom < 2.6) return
  const w = house ? .95 : 3.1, h = house ? 1.4 : 1.9
  const at = (t, y, d) => [a[0] + (b[0] - a[0]) * t + normal[0] * d, y, a[1] + (b[1] - a[1]) * t + normal[2] * d]
  const quad = (kind, t, half, y0, y1, d, ...paint) => make.face(kind, [at(t - half, y0, d), at(t + half, y0, d), at(t + half, y1, d), at(t - half, y1, d)], ...paint, normal)
  for (let floor = 0; floor < storeys; floor++) for (let bay = 0; bay < bays; bay++) {
    const pick = (id * 31 + floor * 17 + bay * 7 + Math.round(length * 10)) % 11
    if (pick === 0) continue
    const t = (bay + .5) / bays, y = bottom + (top - bottom) * floor / storeys + (house ? .95 : 1.05)
    if (y + h > top - .15) continue
    quad(M.PLAIN, t, (w + .22) / 2 / length, y - .11, y + h + .11, .02, house ? 0xdedbd2 : 0x2b2d2f, 3, 0, 0)
    quad(M.GLASS, t, w / 2 / length, y, y + h, .035, 0x8fa3a8, id + floor * 5 + bay & 255, house ? 3 : 0, 45)
  }
}

function gable(make, { path, eave, ridge: surveyed, id }, tint, wallKind) {
  let along = [1, 0], longest = 0
  path.forEach(([x, z], i) => {
    const [u, v] = path[(i + 1) % path.length], length = Math.hypot(u - x, v - z)
    if (length > longest) [longest, along] = [length, [(u - x) / length, (v - z) / length]]
  })
  const span = axis => {
    const values = path.map(([x, z]) => x * axis[0] + z * axis[1])
    return [Math.min(...values), Math.max(...values)]
  }
  let across = [-along[1], along[0]]
  let [a0, a1] = span(along), [b0, b1] = span(across)
  if (b1 - b0 > a1 - a0) [along, across, a0, a1, b0, b1] = [across, along, b0, b1, a0, a1]
  const mid = (b0 + b1) / 2, over = .4
  const ridge = Math.min(surveyed, eave + (b1 - b0) * .42)
  const at = (a, b, y) => [along[0] * a + across[0] * b, y, along[1] * a + across[1] * b]
  const fall = (ridge - eave) / ((b1 - b0) / 2)
  const roof = roofTints[id % roofTints.length]
  for (const [side, b] of [[-1, b0], [1, b1]]) {
    const low = eave - fall * over, n = [across[0] * side * fall, 1, across[1] * side * fall]
    const size = Math.hypot(...n)
    make.face(M.MEMBRANE, [at(a0 - over, b + side * over, low), at(a1 + over, b + side * over, low), at(a1 + over, mid, ridge + .06), at(a0 - over, mid, ridge + .06)], roof, id & 255, 0, 0, n.map(v => v / size))
  }
  for (const [side, a] of [[-1, a0], [1, a1]]) {
    const n = [along[0] * side, 0, along[1] * side]
    make.face(wallKind, [at(a, b0, eave), at(a, b1, eave), at(a, mid, ridge)], tint, id & 255, 30, 0, n)
    if (id % 3 === 0 && !(id % 2)) make.beam(M.BRICK, at((a0 + a1) / 2, mid + .5, ridge - .8), at((a0 + a1) / 2, mid + .5, ridge + .8), .6, .6, 0x8a5743, id & 255)
  }
}

function building(make, item, triangulate) {
  const { path, base, eave, ridge, id } = item
  const house = ridge > 0
  const tint = house ? houseTints[id % houseTints.length] : blockTints[id % blockTints.length]
  const kind = house ? M.WOOD : id % 3 ? M.BRICK : M.BLOCK
  const bottom = Math.min(base, ...path.map(([x, z]) => ringHeight(x, z))) - .4
  const parapet = house ? 0 : .5
  const turn = path.reduce((sum, [x, z], i) => {
    const [u, v] = path[(i + 1) % path.length]
    return sum + x * v - u * z
  }, 0)
  path.forEach((a, i) => {
    const b = path[(i + 1) % path.length], length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (length < .2) return
    const side = turn > 0 ? 1 : -1
    const normal = [(b[1] - a[1]) / length * side, 0, -(b[0] - a[0]) / length * side]
    make.face(kind, [[a[0], bottom, a[1]], [b[0], bottom, b[1]], [b[0], eave + parapet, b[1]], [a[0], eave + parapet, a[1]]], tint, id & 255, 45, 0, normal)
    glazing(make, a, b, normal, base + (house ? .5 : 0), eave, id, house)
  })
  if (house) gable(make, item, tint, kind)
  else for (const triangle of triangulate(path)) make.face(M.MEMBRANE, triangle.map(i => [path[i][0], eave, path[i][1]]), 0x6d6860, id & 255, 0, 0, [0, 1, 0])
}

export const homes = sector => function* ({ make }, { triangulate }) {
  for (const item of buildings[sector]) {
    building(make, item, triangulate)
    yield
  }
}

export const grove = sector => function* ({ make }) {
  for (const [order, [x, z, height]] of trees[sector].entries()) {
    const roll = random(Math.round(x * 13 + z * 101)), base = ringHeight(x, z) - .2
    const tint = crownTints[Math.floor(roll() * crownTints.length)]
    const lean = [(roll() - .5) * .6, (roll() - .5) * .6]
    make.tube(M.BARK, [[x, base, z], [x + lean[0], base + height * .4, z + lean[1]], [x + lean[0] * 2, base + height * .72, z + lean[1] * 2]], t => height * .018 * (1.2 - t), 0x5f564a, 5, order & 255)
    const reach = height * (.24 + roll() * .08), middle = base + height * .63
    for (let i = 0; i < 38; i++) {
      const a = roll() * 6.283, v = roll() * 2 - 1, r = reach * (.45 + .55 * Math.sqrt(roll()))
      const flat = Math.sqrt(1 - v * v), n = [Math.cos(a) * flat, v * .8 + .35, Math.sin(a) * flat]
      const p = [x + lean[0] * 1.6 + Math.cos(a) * flat * r, middle + v * height * .36, z + lean[1] * 1.6 + Math.sin(a) * flat * r]
      const size = height * (.09 + roll() * .05), spin = roll() * 6.283, tip = (roll() - .5) * 1.8
      const u = [Math.cos(spin) * size, 0, Math.sin(spin) * size]
      const w = [-Math.sin(spin) * Math.sin(tip) * size, Math.cos(tip) * size, Math.cos(spin) * Math.sin(tip) * size]
      const at = (s, t) => p.map((value, k) => value + u[k] * s + w[k] * t)
      make.face(M.LEAF, [at(-.8, -.5), at(.2, -.9), at(.9, .1), at(.1, .9), at(-.7, .5)], tint, i * 7 & 255, 0, 0, n.map(value => value / Math.hypot(...n)))
    }
    yield
  }
}
