import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { author } from '../scene/engine/author.mjs'
import { surfacePages } from '../scene/engine/compile.mjs'
import { decode, encode } from '../scene/engine/codec.js'
import { divide, frame } from '../scene/engine/grid.mjs'
import { definePlace } from '../scene/places/define.mjs'
import { BRICK, STEEL } from '../scene/library/mason.js'
import { shed } from '../scene/places/tyler/shed.js'
import { livefront } from '../scene/places/tyler/front.js'
import { stairs } from './fixtures/stairwell.mjs'

function cut(site, width) {
  const contents = author(site.recipe)
  const tiles = divide(site, contents, width)
  const output = new Map()
  for (const [key, tile] of tiles) {
    const packets = []
    const pages = surfacePages(tile.rows, data => packets.push(data) - 1)
    const geometry = pages.map(page => decode(gunzipSync(packets[page.url])))
    output.set(key, { ...tile, pages, geometry })
  }
  return output
}

function road({ make }) {
  const corners = [[-330, 1, -216], [-330, -4, 180], [320, -3, 180], [320, 2, -216]]
  make.face(BRICK, corners, 0x82523b, 135, 39, 249)
}

test('a rotated ramp preserves winding, paint, area and exact decoded edge pairs over several grid sizes', () => {
  const site = definePlace({ origin: [-473, -8.5], heading: -.53 }, { skin: road })
  const { world } = frame(site)
  for (const width of [64, 128, 192, 256]) {
    const tiles = cut(site, width)
    const edges = new Map()
    let area = 0
    for (const { pages, geometry, clip: [x, z, u, v] } of tiles.values()) {
      assert.equal(pages.length, 1)
      assert.equal(pages[0].tier, 0)
      assert.deepEqual(pages[0].sources, ['road'])
      const [{ position, traits, index }] = geometry
      const local = i => position.slice(i * 3, i * 3 + 3)
      for (let i = 0; i < index.length; i += 3) {
        const p = [...index.slice(i, i + 3)].map(local)
        const [[a, , b], [c, , d], [e, , f]] = p
        const size = ((d - b) * (e - a) - (f - b) * (c - a)) / 2
        assert.ok(size >= 0)
        area += size
        const points = p.map(([x, , z]) => world(x, z))
        for (let k = 0; k < 3; k++) {
          const [m, n] = points[k]
          assert.ok(m >= x - .0001 && m <= u + .0001 && n >= z - .0001 && n <= v + .0001)
          const next = points[(k + 1) % 3]
          const along = (plane, a, b) => Math.max(Math.abs(plane - a), Math.abs(plane - b)) < .0001
          if ([x, u].some(i => along(i, m, next[0])) || [z, v].some(i => along(i, n, next[1]))) {
            const key = [p[k].join(','), p[(k + 1) % 3].join(',')].sort().join('/')
            edges.set(key, (edges.get(key) ?? 0) + 1)
          }
        }
      }
      for (let i = 4; i < traits.length; i += 8) assert.deepEqual([...traits.slice(i, i + 4)], [BRICK, 135, 39, 249])
    }
    assert.ok(Math.abs(area - 650 * 396) < .1)
    assert.ok(edges.size > 4)
    for (const [key, n] of edges) assert.equal(n, 2, key)
  }
})

test('a face lying on a plane has one owner and a tube keeps signed normals', () => {
  function fence({ make }) {
    make.face(BRICK, [[0, 0, -128], [0, 4, -128], [0, 4, 0], [0, 0, 0]], 0xdddddd)
    make.detail(.008, () => make.tube(STEEL, [[-19, 1, -7], [14, 3, -7]], .028, 0xaaaaaa, 8))
  }
  const tiles = cut(definePlace({ origin: [0, 0] }, { skin: fence }), 128)
  assert.deepEqual([...tiles.keys()].sort(), ['-1,-1', '0,-1'])
  for (const [key, { pages, geometry }] of tiles) {
    const i = pages.findIndex(page => page.error === .008)
    assert.equal(pages.length, key === '0,-1' ? 2 : 1)
    assert.ok(geometry[i].normal.some(n => n < -100))
    assert.ok(geometry[i].normal.some(n => n > 100))
    if (key === '0,-1') assert.equal(pages.find(page => page.tier === 0).triangles, 2)
  }
})

test('one anchor owns a whole model and its label even on a grid crossing', () => {
  const placed = [0, -128, 127.999, 128]
  function avenue({ make, letters }) {
    for (const x of placed) {
      make.place('lampStandard', [x, 0, 0], 6, x)
      letters.write('ABC', [x, 5, 0], [1, 0, 0], [0, 1, 0], 4, 1, 0xffffff)
    }
  }
  const tiles = cut(definePlace({ origin: [0, 0] }, { skin: avenue }), 128)
  assert.equal(tiles.size, 3)
  for (const [key, { placements, lettering }] of tiles) {
    const expected = placed.filter(x => Math.floor(x / 128) + ',0' === key)
    assert.deepEqual(placements.map(p => p.seed), expected)
    assert.deepEqual(lettering.map(p => p.args[1][0]), expected)
  }
})

test('a rotated stairwell contributes ground, steps and four accurately bounded quarters', () => {
  const content = author(stairs.recipe)
  const tiles = divide(stairs, content)
  assert.equal(tiles.size, 4)
  const walks = new Set()
  for (const { key, rows, graded, walks: pieces, clip } of tiles.values()) {
    assert.ok(graded && rows.length && pieces.length, key)
    assert.equal(clip[2] - clip[0], 128)
    pieces.forEach(w => walks.add(w))
  }
  assert.deepEqual(walks, new Set(content.walks))
  assert.throws(() => divide(stairs, content, 0), /width/)
})

test('Crown Iron Works shed and post stay behind the brick when a tile changes bounds', () => {
  const { parts } = author(group => group('skin', shed, livefront))
  const [shedParts, brickParts] = parts
  function faces(part, x, y) {
    return part.spans.filter(({ bounds: [left, low, , right, high, front] }) =>
      x > left && x < right && low < y && high > y && Math.abs(front) < .01)
  }
  function read(part, span, bounds = span.bounds) {
    return decode(encode([{ part, span }], bounds, true).data).position
  }
  for (const y of [17.6, 19.3]) {
    const metal = faces(shedParts, -47.3, y)
    const brick = faces(brickParts, -47.3, y)
    assert.equal(metal.length, 1)
    assert.equal(brick.length, 1)
    const panel = read(shedParts, metal[0])
    assert.deepEqual(panel, read(shedParts, metal[0], [-206, -10, -158, 104, 44, 114]))
    const front = p => Math.max(...p.filter((_, i) => i % 3 === 2))
    assert.ok(Math.abs(front(read(brickParts, brick[0])) - front(panel) - .002) < .000062)
  }
})

test('the tile codec keeps high position bits when welding and rejects truncation', () => {
  const { parts: [part] } = author(group => group('skin', ({ make }) => {
    make.face(STEEL, [[-8, 0, 0], [0, 0, 0], [0, 0, -8]], 0xeeeeee)
  }))
  const [span] = part.spans
  for (const tiled of [true, false]) {
    const { data } = encode([{ part, span }], span.bounds, tiled)
    const mesh = decode(data)
    assert.equal(mesh.position.length, 9)
    assert.equal(new Set(mesh.index).size, 3)
    assert.throws(() => decode(data.slice(0, -1)), /geometry/)
  }
})
