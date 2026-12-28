import { readTile } from '../scene/engine/packet.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { publish } from '../scene/engine/world.mjs'
import { compile } from '../scene/engine/compile.mjs'
import { geometry } from '../scene/engine/mesh.js'
import { decode } from '../scene/engine/codec.js'
import { decodeManifest, encodeManifest } from '../scene/engine/manifest.js'
import { admission, pool } from '../scene/engine/pool.js'
import { spatialIndex, searchDistance, approachDistance, releaseDistance } from '../scene/engine/space.js'
import { STEEL, GLASS, MESH, PAINT } from '../scene/library/mason.js'

const next = () => new Promise(resolve => setImmediate(resolve))
const page = url => ({ url, memory: 10, bytes: 2 })

test('opaque structures and stems avoid fragment rejection while foliage, fences and paint keep it', () => {
  const { pages } = compile(group => {
    group('skin', ({ make }) => {
      make.box(STEEL, 0, 3, 0, 3, 0, 1, 0x404040)
      make.box(MESH, 0, 3, 0, 3, 2, 3, 0x555555)
      make.place('canopy', [-3, 0, 0], 5)
      make.place('rays', [1, 0, 4], .69)
    })
    group('paint', ({ make }) => make.box(PAINT, 0, 3, 0, .02, 0, .1, 0xffee22))
  }, () => '')
  const surfaces = model => new Set(pages.filter(p => p.model === model).map(p => p.surface))
  assert.deepEqual(surfaces(undefined), new Set(['skin', 'cutout', 'paint']))
  assert.deepEqual(surfaces('canopy'), new Set(['plant']))
  assert.deepEqual(surfaces('rays'), new Set(['stems']))
})

test('compile each primitive into one detail band, preserve millimetre relief and share trees', () => {
  const data = []
  const block = compile(group => group('skin', function shop({ make }) {
    make.box(GLASS, 0, 100, 10, 10.002, 0, 2, 0x112233)
    make.box(STEEL, 3, 3.02, 10, 10.02, 2, 2.02, 0x556677)
    for (let n = 0; n < 12; n++) make.place('canopy', [n, 0, 0], 6 + n)
  }), packet => data.push(gunzipSync(packet)) - 1)
  assert.equal(block.placements.length, 12)
  assert.equal(block.pages.filter(p => p.model).length, 1)
  assert.equal(block.pages.find(p => p.model).surface, 'plant')
  const [wall, bolt] = block.pages
  assert.equal(wall.tier, 0)
  assert.equal(bolt.tier, 3)
  assert.deepEqual(wall.sources, ['shop'])
  const { position, normal, traits, index } = decode(data[wall.url])
  assert.equal(index.length, 36)
  assert.equal(traits[4], GLASS)
  assert.equal(normal[0], 0)
  assert.equal(normal[2], 127)
  assert.ok(normal.includes(-127))
  const mesh = geometry(wall, data[wall.url])
  const { paint, trait } = mesh.attributes
  assert.equal(paint.data, trait.data)
  assert.equal(mesh.attributes.normal.getZ(0), 1)
  assert.equal(trait.getX(0), GLASS)
  const bytes = [paint.data, mesh.attributes.normal, mesh.attributes.position, mesh.index]
    .reduce((sum, a) => sum + a.array.byteLength, 0)
  assert.equal(bytes, wall.memory)
  assert.ok(Math.abs(Math.max(...position.filter((v, i) => i % 3 === 1)) - 10.002) < .00001)
  assert.throws(() => decode(data[0].slice(0, -1)), /Invalid/)
  assert.throws(() => decode(new Uint8Array(1)), /Truncated/)
})

test('welding shares aligned paving while retaining normals, paint, material and source boundaries', () => {
  const raw = []
  function panel(make, x, tint = 0x444444, kind = STEEL, facing = 1, wear = 0) {
    make.face(kind, [[x, 0, 2], [x + 2, 0, 2], [x + 2, 0, 0], [x, 0, 0]],
      tint, 17, wear, 0, [0, facing, 0])
  }
  const { pages } = compile(group => {
    group('skin', function left({ make }) {
      panel(make, 0)
    }, function right({ make }) {
      panel(make, 2)
      panel(make, 0, 0x333333)
      panel(make, 0, undefined, GLASS)
      panel(make, 0, undefined, undefined, -1)
      panel(make, 0, undefined, undefined, 1, 99)
    })
  }, packet => raw.push(gunzipSync(packet)) - 1)
  assert.equal(pages.length, 1)
  const page = pages[0]
  const { position, index, traits, normal } = decode(raw[page.url])
  assert.deepEqual(page.ends, [2, 12])
  assert.deepEqual(page.sources, ['left', 'right'])
  assert.equal(position.length / 3, 22)
  assert.equal(page.memory, 22 * 24 + 36 * 2)
  assert.equal(index[1], index[6])
  assert.equal(index[2], index[11])
  assert.equal(normal[index[24] * 4 + 1], -127)
  assert.equal(traits[index[18] * 8 + 4], GLASS)
  assert.equal(traits[index[30] * 8 + 6], 99)
})

test('the spatial index ignores remote places and includes rotated boxes at negative coordinates', () => {
  const sites = Array.from({ length: 10000 }, (_, i) => ({
    id: i, origin: [i * 2200 - 520, -10], extent: [0, 0, 300, 20], floor: 5, heading: Math.PI / 2,
  }))
  const search = spatialIndex(sites, 100)
  const eye = new Vector3(-510, 7, -300)
  assert.equal(search(eye).length, 1)
  assert.equal(search(eye)[0].box.distanceToPoint(eye), 0)
})

test('shared downloads coalesce and the byte ceiling evicts the oldest unreferenced page', async () => {
  let requests = 0, released = 0
  const cache = pool({ capacity: 20, fetch: async () => ++requests, decode: () => ({ dispose: () => released++ }) })
  cache.begin()
  const a = cache.want(page('a'), 3)
  assert.equal(a, cache.want(page('a'), 1))
  cache.want(page('b'), 2)
  cache.advance()
  assert.equal(requests, 2)
  await next()
  assert.equal(cache.advance().memory, 20)
  cache.begin()
  cache.want(page('a'), 1)
  cache.want(page('c'), 2)
  cache.want(page('d'), 3)
  assert.equal(cache.advance().skipped, 1)
  await next()
  const status = cache.advance()
  assert.equal(status.peak, 20)
  assert.equal(status.evicted, 1)
  assert.equal(released, 1)
  cache.clear()
  assert.equal(released, 3)
})

test('the page cache expires on a stationary screen and cancels release on a warm return', async t => {
  let disposed = 0
  const cache = pool({ capacity: 100, fetch: async () => 1, decode: () => ({ dispose: () => disposed++ }) })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  cache.begin()
  cache.want(page('a'), 0)
  cache.want(page('b'), 1)
  cache.advance()
  await next()
  assert.equal(cache.advance().memory, 20)
  cache.begin()
  cache.advance()
  t.mock.timers.tick(4900)
  assert.equal(cache.stats().evicted, 0)
  cache.begin()
  assert.ok(cache.want(page('b'), 1).value)
  cache.advance()
  t.mock.timers.tick(110)
  assert.equal(cache.stats().memory, 10)
  assert.equal(disposed, 1)
  cache.begin()
  for (let i = 0; i < 1000; i++) cache.advance()
  assert.equal(cache.stats().memory, 10)
  t.mock.timers.tick(5000)
  assert.equal(cache.stats().memory, 0)
  assert.equal(disposed, 2)
})

test('admit complete foundations before refinement and leave oversize shells in place', () => {
  const lots = [17, 15, 11, 2].map((baseMemory, i) => ({ distance: 10 * i, tile: { baseMemory, draws: 2, shadows: 300 } }))
  const limits = { memory: 30, draws: 12, shadows: 3000 }
  const { admitted, deferred } = admission(lots.slice().reverse(), limits)
  assert.deepEqual(admitted, [lots[0], lots[2], lots[3]])
  assert.equal(deferred, 1)
  assert.deepEqual(admission(lots, { ...limits, memory: 10 }).admitted, [lots[3]])
  assert.equal(admission(lots, { ...limits, memory: 80, draws: 4 }).admitted.length, 2)
  assert.equal(admission(lots, { ...limits, memory: 80, shadows: 899 }).admitted.length, 2)
})

test('a held tile competes at its apparent distance and still pays its full cost', () => {
  const base = { draws: 10, baseMemory: 50, shadows: 120 }
  const near = { tile: base, distance: 15 }
  const plain = { tile: base, distance: 130 }
  const held = { tile: { ...base, hold: 2 }, distance: 220 }
  const limits = { draws: 20, memory: 100, shadows: 240 }
  const choice = admission([plain, held, near], limits)
  assert.deepEqual(choice.admitted, [near, held])
  assert.equal(choice.draws, 20)
  assert.equal(choice.memory, 100)
  assert.equal(choice.shadows, 240)
  assert.equal(held.distance, 220)
})

test('nearby details take draws before a distant tile without forcing a reservation in flight', () => {
  const lots = [0, 48, 120, 143].map((distance, i) => ({
    distance, tile: { baseMemory: 100, draws: 6, extras: i === 0 ? 3 : 8, shadows: 5 },
  }))
  const limits = { draws: 24, extras: 6, memory: 500, shadows: 50 }
  const close = admission(lots, limits, 1)
  assert.equal(close.draws, 18)
  assert.deepEqual(close.admitted, lots.slice(0, 3))
  assert.equal(admission(lots, { ...limits, draws: 6 }, 1).admitted[0], lots[0])
  assert.equal(admission(lots.map(row => ({ ...row, distance: row.distance + 100 })), limits, 1).draws, 24)
  assert.equal(admission(lots.map(row => ({ ...row, tile: { ...row.tile, extras: 0 } })), limits, 1).draws, 24)
})

test('departing aborts downloads and a late response cannot populate a new visit', async () => {
  let finish, signal
  const cache = pool({ capacity: 20, fetch: (_, s) => new Promise(resolve => {
    finish = resolve
    signal = s
  }), decode: () => assert.fail('stale data') })
  cache.begin()
  cache.want(page('a'), 1)
  cache.advance()
  cache.begin()
  cache.advance()
  assert.ok(signal.aborted)
  finish(new Uint8Array(2))
  await next()
  assert.equal(cache.advance().received, 0)
})

test('manual retry recovers a failed request and concurrent work is bounded', async () => {
  let attempts = 0
  const cache = pool({ capacity: 20, concurrency: 1, fetch: async () => {
    if (!attempts++) throw Error('offline')
    return 3
  }, decode: (_, v) => v })
  cache.begin()
  const first = cache.want(page('a'), 0)
  cache.want(page('b'), 1)
  assert.equal(cache.advance().pending, 1)
  await next()
  assert.equal(first.error, 'offline')
  cache.retry()
  cache.advance()
  await next()
  cache.advance()
  assert.equal(first.value, 3)
  await next()
  assert.equal(cache.advance().waiting, 0)
})

test('plant identities can share one mesh, keep evidence local and leave generic models unlabelled', () => {
  const stand = group => group('foliage', 'example.js', function bank({ make }) {
    make.plant('susan', [0, 1, 2], .6, 5, { observation: { credit: 'example', url: 'https://example.org' } })
    make.plant('oxeye', [3, 1, 2], .9, 6)
    make.plant('silver', [4, 1, 5], 10, 7)
    make.plant('amur', [5, 1, 6], 4, 8)
    make.place('grass', [2, 1, 4], .3)
  })
  const { pages, placements, flora } = compile(stand, () => '')
  const [flower, oxeye, silver, amur, grass] = placements
  assert.equal(flower.model, oxeye.model)
  assert.notEqual(flower.disk, oxeye.disk)
  const heads = pages.filter(p => p.model === flower.model)
  assert.equal(heads.filter(page => !page.role).length, 1)
  assert.equal(heads.filter(page => page.role === 'proxy').length, 1)
  assert.equal(amur.model, silver.model)
  assert.ok(flower.observation && !oxeye.observation && !grass.species)
  assert.equal(flora[amur.species].scientific, 'Acer ginnala')
  assert.equal(flora[oxeye.species].bloom, 'June–September')
  assert.equal(amur.source, 'example.js · bank')
  const invalid = (...args) => compile(group => group('foliage', ({ make }) => make.plant(...args)), () => '')
  assert.throws(() => invalid('invented'), /species/)
  assert.throws(() => invalid('amur', [0, 0, 0], 3, 1, { observation: {} }), /observation/)
  assert.throws(() => invalid('amur', [0, 0, 0], 3, 1, { yaw: NaN }), /placement/)
})

test('publishing validates place frames, emits a shared mesh once and retains per-place manifests', () => {
  const square = {
    id: 'square', origin: [-50, 320], heading: .42, floor: -1.27,
    recipe: group => group('skin', function paving({ make }) {
      make.box(STEEL, 1, 4, -.41, -.01, -1, 3, 0x555555)
    }),
  }
  const store = new Map()
  const sink = (key, data) => {
    assert.ok(!store.has(key))
    store.set(key, data)
  }
  const { tiles, sites, programs, distant } = publish(sink, [square, { ...square, id: 'triangle', origin: [-24, 24] }])
  assert.equal(distant.length, 1)
  assert.ok(store.has(distant[0].url.slice(2)))
  assert.equal(store.size, 2 + distant.length)
  assert.equal(tiles.length, 2)
  assert.ok(sites.every(site => !site.url && site.bounds.length === 6))
  assert.deepEqual(programs, ['skin'])
  const roots = tiles.map(tile => {
    const bytes = gunzipSync(store.get(tile.url.slice(2)))
    const [{ pages }] = readTile(bytes)
    assert.ok(tile.memory >= Math.max(pages[0].data.length, pages[0].memory))
    assert.equal(tile.baseMemory, tile.memory)
    assert.ok(pages[0].data.length)
    return pages[0].url
  })
  assert.equal(roots[0], roots[1])
  assert.throws(() => publish(() => {}, [square, square]), /duplicate/)
  for (const patch of [{ id: 'a/b' }, { id: undefined }, { floor: NaN }, { hold: .5 },
    { coverage: [8, 3, 7, 5] }]) {
    assert.throws(() => publish(() => {}, [{ ...square, ...patch }]), /Invalid/)
  }
})

test('packed place tables preserve the chosen setting, transform, seed and evidence at each instance', () => {
  const observation = { credit: 'A park record', url: 'https://example.org/trees/1' }
  const source = compile(group => group('foliage', 'a-site.mjs', function stand({ make, light }) {
    make.plant('silver', [-1, 14, 8], 6, .01234567891, { width: 1.2, yaw: Math.PI / 2, observation })
    make.plant('amur', [2, 13, 6], 4, 9)
    make.plant('amur', [281, 10, -41], 2, 7)
    for (let x = 0; x < 512; x++) light.lamp([x, 21, 7], 0xeedd77, 4 + x % 3, 13, [0, -1, 0], .1)
  }), () => '')
  const { body, memory } = encodeManifest(source)
  const { groups, fixtures } = decodeManifest(body)
  assert.equal(fixtures.length, 512)
  assert.deepEqual(fixtures.at(511), source.fixtures[511])
  const { cells } = groups.get('clump')
  assert.equal(cells.length, 1)
  assert.equal(cells[0].length, 3)
  assert.deepEqual(cells[0].item(2).at, [281, 10, -41])
  assert.deepEqual(cells[0].item(1).at, [2, 13, 6])
  const first = cells[0].item(0)
  assert.deepEqual(first.at, [-1, 14, 8])
  assert.equal(first.source, 'a-site.mjs · stand')
  assert.deepEqual(first.observation, observation)
  assert.equal(first.species, 'silver')
  assert.equal(first.seed, .01234567891)
  assert.equal(first.model, 'clump')
  assert.ok(Math.abs(first.width - 1.2) < .00001)
  assert.ok(Math.abs(cells[0].data[4]) < 1e-6)
  assert.ok(Math.abs(cells[0].data[5] - 1.2) < .00001)
  assert.equal(cells[0].item(1).species, 'amur')
  assert.equal(cells[0].item(1).observation, undefined)
  assert.ok(memory > body.length)
  assert.throws(() => decodeManifest(body.slice(0, 4)), /Truncated/)
  const bad = body.slice()
  bad[0] = 0
  assert.throws(() => decodeManifest(bad), /Invalid/)
  assert.throws(() => decodeManifest(body.slice(0, -4)), /Invalid/)
})

test('a broad model contributes its full radius to the batch regardless of nominal height', () => {
  const stand = compile(group => group('foliage', function hedge({ make }) {
    make.place('shrub', [12, 5, 3], 1, 3, 2)
  }), () => '')
  const { groups } = decodeManifest(encodeManifest(stand).body)
  const { bounds, cells } = groups.get('shrub')
  assert.ok(cells[0].reach > 1.8)
  assert.ok(bounds.containsPoint(new Vector3(15.6, 5, 3)))
})

test('differencing retains every Float32 bit across sign changes, rotations and offset buffers', () => {
  const source = compile(group => group('skin', function row({ make, light }) {
    for (let i = 0; i < 1025; i++) {
      const y = i === 0 ? -0 : Math.sin(i * 1.2) * 8
      const at = [i / 9, y, 10 + Math.cos(i)]
      make.place('seat', at, .45 + i % 7 * .004, i - 512, .95, { yaw: 2.6 * i })
      light.lamp(at, 0xecc99a, .1, 3)
    }
  }), () => '')
  const { body } = encodeManifest(source)
  const padded = Buffer.alloc(body.length + 16)
  padded.set(body, 12)
  const bytes = padded.subarray(12, -4)
  const { groups, fixtures } = decodeManifest(bytes)
  assert.deepEqual(new Uint8Array(bytes), body)
  const [{ data }] = groups.get('seat').cells
  const expected = new Float32Array(source.placements.flatMap(({ at, height, seed, width, yaw }) =>
    [...at, height, width * Math.cos(yaw), width * Math.sin(yaw), seed, 0]))
  assert.deepEqual(new Uint32Array(data.buffer, data.byteOffset, data.length), new Uint32Array(expected.buffer))
  for (let i = 0; i < fixtures.length; i++) assert.deepEqual(fixtures.at(i)[0], source.fixtures[i][0].map(Math.fround))
})

test('a turn holds tiles only within the release band and resource budgets', () => {
  assert.ok(approachDistance < releaseDistance && releaseDistance <= searchDistance)
  const tile = { baseMemory: 10, draws: 1, shadows: 10 }
  const nearby = { tile, distance: approachDistance - 1 }
  const held = { tile, distance: releaseDistance - 1 }
  const limits = { memory: 20, draws: 1, shadows: 100 }
  assert.deepEqual(admission([held, nearby], limits).admitted, [nearby])
  assert.deepEqual(admission([held, nearby], { ...limits, draws: 4, memory: 10 }).admitted, [nearby])
})

test('more than four tiles can share a resource with one charge against the memory budget', () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({
    distance: i, tile: { draws: 1, shadows: 1, baseMemory: 111, shared: [['fixture', 100]] },
  }))
  const result = admission(rows, { memory: 209, draws: 10, shadows: 20 })
  assert.equal(result.admitted.length, 9)
  assert.equal(result.memory, 199)
  assert.equal(result.deferred, 1)
})

test('shared print textures never let other pages spend the ink allowance', async () => {
  let released = 0
  const cache = pool({ capacity: 20, inkBudget: 15, fetch: async () => 1, decode: () => ({ dispose: () => released++ }) })
  cache.begin()
  for (const name of ['a', 'b', 'c']) cache.want(page(name), 1)
  const poster = { ...page('poster'), type: 'ink', memory: 15 }
  const first = cache.want(poster, 2)
  assert.equal(first, cache.want(poster, 3))
  assert.equal(cache.advance().skipped, 1)
  await next()
  const status = cache.advance()
  assert.equal(status.memory, 35)
  assert.equal(status.ink, 15)
  cache.begin()
  cache.want(page('b'), 1)
  cache.want(page('c'), 2)
  cache.advance()
  await next()
  const result = cache.advance()
  assert.equal(result.memory, 20)
  assert.equal(result.ink, 0)
  assert.equal(result.peak, 35)
  assert.equal(released, 2)
  cache.clear()
  assert.equal(released, 4)
})

test('shadow reservations cover the full release interval of a ranged layer at every zoom', () => {
  const tile = { baseMemory: 5, draws: 3, shadows: 470, shadowRanges: [[140, 210], [280, 180]] }
  const limits = { memory: 10, draws: 6, shadows: 260 }
  for (const zoom of [.5, 1, 2, 3]) {
    const at = distance => admission([{ tile, distance }], limits, zoom)
    assert.equal(at(200 * zoom).deferred, 1)
    assert.equal(at(201 * zoom).shadows, 260)
    assert.equal(at(400 * zoom).shadows, 260)
    assert.equal(at(401 * zoom).shadows, 80)
  }
  assert.equal(admission([{ tile, distance: 480 }], limits).deferred, 1)
})
