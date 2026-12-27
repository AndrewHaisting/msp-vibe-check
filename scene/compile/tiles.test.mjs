import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MESH, PLAIN } from '../library/finishes.js'
import { unpack } from '../engine/unpack.js'
import { Soup } from './soup.js'
import { grow, ready } from './tiles.js'
import { plates, rods, weld } from './weld.js'

await ready
const faces = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]

function box(soup, [x, y, z], [w, h, d], color) {
  const size = [w / 2, h / 2, d / 2]
  for (const [n, u, v] of faces) {
    const ids = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => soup.vertex([x, y, z].map((c, k) => c + size[k] * (n[k] + u[k] * a + v[k] * b)), n, color, PLAIN))
    soup.join(ids[0], ids[1], ids[2])
    soup.join(ids[0], ids[2], ids[3])
  }
}

function town(blocks = 24) {
  const soup = new Soup()
  for (let i = 0; i < blocks; i++) for (let j = 0; j < blocks; j++) {
    const height = 8 + (i * 7 + j * 5) % 20
    box(soup, [i * 20 + 10, height / 2, j * 20 + 10], [12, height, 12], [150, 90, 70])
    for (let k = 0; k < 24; k++) box(soup, [i * 20 + 4 + k % 6 * .3, 2 + Math.floor(k / 6) * .4, j * 20 + 3.8], [.2, .3, .1], [60, 90, 120])
  }
  return { ...soup.take(), instances: [], lamps: [], sparks: [], error: 0 }
}

function compile(content) {
  const files = new Map()
  const { node } = grow(content, 0, 0, 512, bytes => {
    const name = 'tile' + files.size
    files.set(name, bytes)
    return name
  }, [], [])
  return { root: node, files }
}

const every = node => [node, ...node.children?.flatMap(every) ?? []]
const { root, files } = compile(town())
const load = node => unpack(files.get(node.file))
const surface = ({ vertices, indices, origin, step }) => {
  const words = new Uint16Array(vertices.buffer), at = i => [0, 1, 2].map(k => words[i * 8 + k] * step + origin[k])
  let area = 0, top = -Infinity
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [at(indices[i]), at(indices[i + 1]), at(indices[i + 2])]
    const u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k])
    area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2
    top = Math.max(top, a[1], b[1], c[1])
  }
  return { area, top }
}

test('each coarser view admits at least as much error and encloses its parts', () => {
  assert.ok(root.children)
  for (const node of every(root)) for (const child of node.children ?? []) {
    assert.ok(node.error >= child.error)
    for (let k = 0; k < 3; k++) assert.ok(node.low[k] <= child.low[k] && node.high[k] >= child.high[k])
  }
})

test('finest tiles keep every authored surface', async () => {
  const leaves = every(root).filter(n => !n.children)
  let area = 0
  for (const leaf of leaves) area += surface(await load(leaf)).area
  const expected = 24 * 24 * (24 * 2 * (.06 + .02 + .03)) + Array.from({ length: 576 }, (_, n) => 8 + (Math.floor(n / 24) * 7 + n % 24 * 5) % 20).reduce((sum, h) => sum + 48 * h + 288, 0)
  assert.ok(Math.abs(area - expected) / expected < .002, area + ' vs ' + expected)
  assert.equal(Math.max(...leaves.map(n => n.error)), 0)
})

test('the coarsest view keeps the skyline and most of the building surface', async () => {
  const fine = await Promise.all(every(root).filter(n => !n.children).map(async n => surface(await load(n))))
  const coarse = surface(await load(root))
  assert.ok(root.triangles < 24 * 24 * 300 / 5)
  assert.ok(Math.abs(coarse.top - Math.max(...fine.map(f => f.top))) < root.error + .1)
  assert.ok(coarse.area > fine.reduce((sum, f) => sum + f.area, 0) * .8)
})

test('welding shares creased corners and leaves smooth normals alone', () => {
  const soup = new Soup()
  box(soup, [0, 0, 0], [1, 1, 1], [100, 100, 100])
  const crisp = weld(soup.take())
  assert.equal(new Set(crisp.index).size, 8)
  for (const i of new Set(crisp.index)) assert.deepEqual([...crisp.traits.subarray(i * 12, i * 12 + 3)], [128, 128, 128])
  const sheet = new Soup(), up = [0, 1, 0]
  const ids = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].map(([x, z]) => sheet.vertex([x, 0, z], up, [90, 120, 60], PLAIN))
  sheet.join(ids[0], ids[1], ids[2])
  sheet.join(ids[3], ids[4], ids[5])
  const smooth = weld(sheet.take())
  assert.equal(new Set(smooth.index).size, 4)
  assert.ok(smooth.traits[1] > 250)
})

test('a thin hanger that simplifies away returns as a rod of the same length', () => {
  const soup = new Soup()
  box(soup, [5, 10, 5], [.04, 20, .04], [40, 90, 80])
  box(soup, [9, 1, 9], [2, 2, 2], [90, 90, 90])
  const content = soup.take(), block = content.index.slice(36)
  const { position, index } = rods(content, block, .3)
  const heights = [...new Set(index)].filter(i => Math.abs(position[i * 3] - 5) < .1).map(i => position[i * 3 + 1])
  assert.equal(heights.length, 6)
  assert.ok(Math.max(...heights) > 19.9 && Math.min(...heights) < .1)
  assert.equal(index.length, 36 + 18)
})

test('a lost sign panel returns as one two-sided rectangle, while cut-out mesh is left alone', () => {
  const lost = finish => {
    const soup = new Soup()
    box(soup, [0, 10, 0], [2.4, 1.2, .05], [200, 20, 10])
    const content = weld(soup.take())
    for (let i = 8; i < content.traits.length; i += 12) content.traits[i] = finish
    return plates(content, new Uint32Array(), .5)
  }
  const { position, index } = lost(PLAIN)
  assert.equal(index.length, 12)
  const used = [...new Set(index)].map(i => [...position.subarray(i * 3, i * 3 + 3)])
  assert.ok(used.every(([x, y, z]) => Math.abs(Math.abs(x) - 1.2) < .001 && Math.abs(Math.abs(y - 10) - .6) < .001 && Math.abs(z) < .001))
  assert.equal(lost(MESH).index.length, 0)
})
