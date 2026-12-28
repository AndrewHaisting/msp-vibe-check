import test from 'node:test'
import assert from 'node:assert/strict'
import { deserialize } from 'node:v8'
import { gunzipSync } from 'node:zlib'
import { preparePlace, planTiles, buildTile, collect } from '../scene/engine/tiles.mjs'
import { decodeManifest } from '../scene/engine/manifest.js'
import { readTile } from '../scene/engine/packet.js'
import { decode } from '../scene/engine/codec.js'
import { definePlace } from '../scene/places/define.mjs'
import { BRICK, CONCRETE } from '../scene/library/mason.js'
import { incremental, moveLamp } from '../performance/incremental.mjs'
import { stairs } from './fixtures/stairwell.mjs'

function compile(sources, width = 128) {
  const files = new Map(), shared = new Map(), inputs = new Map()
  const records = sources.map(source => {
    const { record, body } = preparePlace(source, shared, width)
    for (const [hash, bytes] of body) inputs.set(hash, bytes)
    return record
  })
  const plans = planTiles(records)
  const results = [...plans.values()].map(plan => buildTile(plan, hash => deserialize(inputs.get(hash))))
  const catalog = collect((name, bytes) => files.set(name, bytes), records, results)
  const load = resource => gunzipSync(files.get(resource.url.slice(2)))
  return { ...catalog, files, load, read: tile => readTile(load(tile)) }
}

test('one tile loads two builders and rotates the neighbouring beam into the receiver frame', () => {
  const source = definePlace({ id: 'yard', floor: 0, origin: [126, 60], heading: Math.PI / 2 }, {
    skin({ make, light }) {
      make.box(BRICK, -1, 1, 0, 1, -1, 1, 0xffffff)
      light.lamp([0, 3, 0], 0xffdaab, 20, 12, [1, -1, 0])
    },
  })
  const wall = definePlace({ id: 'block', floor: 0, origin: [128, 60] }, {
    skin({ make }) {
      make.box(BRICK, -8, 8, 1, 4, 0, .3, 0xaaaabb)
      make.place('postCap', [0, 4, .1], .04)
    },
  })
  const { tiles, sites, read } = compile([source, wall])
  assert.equal(tiles.length, 2)
  assert.equal(tiles[0].layers.length, 2)
  assert.deepEqual(sites[0].bounds, [125, 0, 59, 127, 1, 61])
  let models = 0
  for (const tile of tiles) {
    const members = read(tile)
    const block = members.find(member => member.id === 'block')
    const [at, , , radius, aim] = block.fixtures.at(0)
    assert.deepEqual(at, [-2, 3, 0])
    assert.equal(radius, 12)
    assert.ok(Math.abs(aim[0]) < 1e-10 && aim[1] === -1 && aim[2] === -1)
    models += block.groups.get('postCap')?.cells[0].length ?? 0
    assert.ok(tile.draws >= members.length && tile.shadows > 0)
    for (const member of members) {
      const mesh = member.pages.find(page => page.data)
      assert.equal(decode(mesh.data).index.length, mesh.triangles * 3)
    }
  }
  assert.equal(models, 1)
})

test('equal coordinates share a tile key across array representations and cache storage', () => {
  function plan(at) {
    const { record } = preparePlace(definePlace({ id: 'bed', floor: 0, origin: [0, 0] }, {
      skin: function garden({ make }) {
        make.place('broadleaf', at, 6, 26, 1.36)
      },
    }))
    return planTiles([record]).get('-1,-1')
  }
  const packed = plan([-19, .84, -10])
  const sparse = Object.assign(new Array(3), { 0: -19, 1: .84, 2: -10 })
  assert.equal(plan(sparse).hash, packed.hash)
  sparse[1] += .01
  assert.notEqual(plan(sparse).hash, packed.hash)
})

test('different nearby fixtures share the receiver height bands across a wall', () => {
  const wall = definePlace({ id: 'bay', origin: [128, 0], floor: 8 }, {
    skin({ make, light }) {
      make.box(BRICK, -72, 72, 8, 22, 8, 8.4, 0xa86644)
      for (const [x, y] of [[-60, 9], [-2, 14], [60, 19]]) light.lamp([x, y, 10], 0xffffbb, 15, 10)
    },
  })
  const { read, tiles, sites } = compile([wall])
  assert.equal(tiles.length, 2)
  assert.deepEqual(sites[0].lampHeights, [9, 19])
  const fixtures = tiles.map(tile => read(tile)[0].fixtures)
  assert.equal(fixtures[0].length, 2)
  assert.equal(fixtures[1].length, 2)
  assert.deepEqual(fixtures[0].at(1), fixtures[1].at(0))
  assert.notEqual(fixtures[0].low, fixtures[1].low)
})

test('room, grade and lamp inputs agree across four tiles at a rotated two-storey building', () => {
  const { tiles, read, load, files } = compile([stairs])
  const members = tiles.map(tile => read(tile)[0])
  assert.equal(members.length, 4)
  const [first] = members
  assert.equal([...files.keys()].filter(key => key.endsWith('room.bin')).length, 1)
  assert.equal([...files.keys()].filter(key => key.endsWith('survey.bin')).length, 1)
  assert.ok(decodeManifest(load(first.survey)).grade.length)
  const { floors, reflections } = decodeManifest(load(first.atlas))
  assert.ok(floors.length && reflections.length)
  for (const { atlas, survey, fixtures, walks } of members) {
    assert.deepEqual(atlas, first.atlas)
    assert.deepEqual(survey, first.survey)
    assert.deepEqual(fixtures.at(0), first.fixtures.at(0))
    assert.ok(walks.length)
  }
  const raw = load(tiles[0])
  assert.throws(() => readTile(raw.subarray(0, -4)), /tile/)
  const broken = raw.slice()
  broken.writeUInt32LE(0xffffffff, 4)
  assert.throws(() => readTile(broken), /tile/)
})

test('changing grid width leaves the measured footprint, per-source identity and grade in place', () => {
  const court = definePlace({ id: 'court', floor: 15, origin: [128, 128], ground: () => 15, coverage: [-90, -30, 90, 30] }, {
    skin: function court({ make }) {
      make.box(CONCRETE, -90, 90, 14.7, 15, -30, 30, 0x999999)
    },
  })
  const small = compile([court], 64), large = compile([court], 256)
  assert.ok(small.tiles.length > large.tiles.length)
  assert.deepEqual(small.sites[0].bounds, large.sites[0].bounds)
  const [single] = large.read(large.tiles[0])
  for (const tile of small.tiles) {
    const [part] = small.read(tile)
    assert.equal(part.survey.url, single.survey.url)
    assert.deepEqual(part.pages[0].sources, ['court'])
  }
  assert.throws(() => compile([court, { ...court, id: 'other' }]), /overlaps/)
  assert.throws(() => compile([court, court]), /duplicate/)
})

test('moving the lot light rebuilds only tiles within range in a fresh compiler', async () => {
  await incremental(async ({ run, touch, change }) => {
    const base = await run(2)
    assert.equal(base.rebuilt.length, base.tiles.length)
    await touch('places/tyler/yard.js')
    const unchanged = await run()
    assert.deepEqual(unchanged.compiled, ['tyler'])
    assert.deepEqual(unchanged.rebuilt, [])
    await moveLamp(change)
    const edited = await run()
    assert.deepEqual(edited.compiled, ['tyler'])
    assert.deepEqual(edited.rebuilt.sort(), ['-5,-16', '-5,-17', '-6,-16', '-6,-17'])
    for (const tile of edited.tiles) {
      const old = base.tiles.find(t => t.key === tile.key)
      assert.equal(old.url !== tile.url, edited.rebuilt.includes(tile.key))
    }
    await change('library/bistro.mjs', '0xbb8f50', '0x112233')
    const library = await run()
    assert.deepEqual(library.compiled.sort(), ['miller', 'tyler'])
    assert.deepEqual(library.rebuilt.sort(), ['-6,-17', '2,-13'])
    assert.deepEqual((await run()).rebuilt, [])
  })
})

test('rotated ground and floors measure just the owned polygon at every grid width', () => {
  const heading = .49, origin = [-192, 256], area = [-73, -10, 73, 10]
  const c = Math.cos(heading), s = Math.sin(heading), dx = c * 73 + s * 10, dz = c * 10 + s * 73
  const expected = [-192 - dx, 5, 256 - dz, -192 + dx, 5, 256 + dz]
  const frame = { origin, heading, floor: 5 }
  const lot = definePlace({ ...frame, id: 'lot', ground: () => 5, coverage: area }, {})
  const deck = definePlace({ ...frame, id: 'deck' }, { skin({ make }) { make.floor(area, 5) } })
  for (const site of [lot, deck]) for (const width of [48, 128, 256]) {
    const { record } = preparePlace(site, new Map(), width)
    for (const [i, value] of record.site.bounds.entries())
      assert.ok(Math.abs(value - expected[i]) < 1e-6)
    assert.ok(record.fragments.size > 1)
    for (const { bounds: [x, , z, u, , v], clip } of record.fragments.values()) {
      assert.ok(x >= clip[0] - 1e-6 && u <= clip[2] + 1e-6)
      assert.ok(z >= clip[1] - 1e-6 && v <= clip[3] + 1e-6)
    }
  }
})
