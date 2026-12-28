import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { publish } from '../scene/engine/world.mjs'
import { geometry } from '../scene/engine/mesh.js'
import { pool, tileBudget, retainedResource } from '../scene/engine/pool.js'
import { STEEL } from '../scene/library/mason.js'

test('the device tier sets one budget for resident and streamed tiles', () => {
  const mib = 1024 ** 2
  for (const [compact, memory, draws, shadows] of [[true, 132, 662, 2050000], [false, 175, 846, 3750000]]) {
    const vacant = tileBudget(compact, 0)
    const full = tileBudget(compact, 41 * mib)
    assert.deepEqual(full.limits, { memory: memory * mib, draws, shadows })
    assert.deepEqual(vacant.limits, full.limits)
    assert.equal(full.capacity, (memory - 41) * mib)
    assert.equal(vacant.capacity, memory * mib)
    const constrained = tileBudget(compact, 41 * mib, 18)
    assert.equal(constrained.capacity, 18 * mib)
    assert.equal(constrained.limits.memory - constrained.capacity, 41 * mib)
    assert.equal(constrained.pages.memory, 18 * mib)
    assert.equal(constrained.inkBudget, full.inkBudget)
    assert.equal(tileBudget(compact, 41 * mib, 200).capacity, full.capacity)
    assert.equal(tileBudget(compact, memory * mib + 1).capacity, 0)
  }
})

test('only count a skipped resource as optional when every request is optional', () => {
  const cache = pool({ capacity: 10 })
  const shared = { url: 'pattern', memory: 15 }
  cache.begin()
  cache.want(shared, 2, 1)
  cache.want(shared, 3, 2)
  const detail = cache.advance()
  assert.equal(detail.skipped, 1)
  assert.equal(detail.skippedRequired, 0)
  cache.want(shared, 1)
  cache.want(shared, 2, 1)
  assert.equal(cache.advance().skippedRequired, 1)
  cache.begin()
  cache.want(shared, 1, 1)
  assert.equal(cache.advance().skippedRequired, 0)
})

const tile = { type: 'tile', memory: 60, url: 'first', bytes: 28 }
const chamber = { ...tile, url: 'next' }

function embedded({ request, build, capacity = 100, parts = 1 } = {}) {
  return pool({
    capacity,
    fetch: async page => {
      assert.equal(page.type, 'tile')
      request?.(page)
      return new Uint8Array([4, 6, 2, 1, 17, 19, 2])
    },
    decode: (page, data) => {
      if (page.type !== 'tile') return build(page, data)
      return [{ pages: Array.from({ length: parts }, (_, i) => ({
        slot: i, url: 'same-' + i, memory: 3, data: data.subarray(i + 1, i + 4), tier: 0,
      })) }]
    },
  })
}

async function mount(cache, descriptor = tile) {
  cache.begin()
  const root = cache.want(descriptor, 0)
  cache.advance()
  await new Promise(resolve => setImmediate(resolve))
  cache.advance()
  return root.value[0].pages
}

test('tile payloads release their byte copies as they decode and leave with their owner', async () => {
  let requests = 0, released = 0
  const cache = embedded({
    parts: 2,
    request: () => requests++,
    build(page, data) {
      assert.equal(data.buffer.byteLength, 3)
      return { first: data[0], dispose: () => released++ }
    },
  })
  const [a, b] = await mount(cache)
  const slow = cache.want(a, 4), fast = cache.want(b, 1)
  assert.equal(cache.want(b, 2), fast)
  assert.ok(!a.data && !b.data)
  const first = cache.advance(0)
  assert.equal(first.waiting, 1)
  assert.equal(first.uploads, 1)
  assert.equal(fast.value.first, 2)
  assert.ok(!fast.data)
  assert.equal(slow.data.length, 3)
  const second = cache.advance(0)
  assert.equal(second.waiting, 0)
  assert.equal(second.uploads, 1)
  assert.equal(slow.value.first, 6)
  assert.ok(!slow.data)
  assert.equal(second.memory, tile.memory)
  assert.equal(requests, 1)
  cache.begin()
  cache.advance()
  assert.equal(released, 0)
  cache.begin()
  cache.want(tile, 0)
  assert.equal(cache.want(a, 7), slow)
  assert.equal(cache.advance().uploads, 0)
  const [c] = await mount(cache, chamber)
  assert.equal(released, 2)
  assert.equal(requests, 2)
  const next = cache.want(c, 2)
  assert.notEqual(slow, next)
  assert.equal(cache.advance().peak, tile.memory)
  cache.clear()
  assert.equal(released, 3)
  assert.equal(cache.stats().memory, 0)
})

test('two live tiles with equal payload URLs have independent lifetimes', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let disposed = 0
  const cache = embedded({ capacity: 200, build: () => ({ dispose: () => disposed++ }) })
  const [a] = await mount(cache)
  const first = cache.want(a, 0)
  cache.advance()
  const [b] = await mount(cache, chamber)
  const second = cache.want(b, 0)
  cache.advance()
  assert.notEqual(first.value, second.value)
  assert.equal(disposed, 0)
  assert.equal(cache.stats().memory, 120)
  t.mock.timers.tick(5001)
  assert.equal(disposed, 1)
  cache.begin()
  cache.want(chamber, 1)
  assert.equal(cache.want(b, 1).value, second.value)
  assert.equal(cache.advance().memory, tile.memory)
  cache.releaseGraphics()
  assert.equal(disposed, 2)
  assert.equal(cache.stats().memory, tile.memory)
  cache.clear()
  assert.equal(disposed, 3)
})

test('a broken inline mesh retries through its tile URL', async () => {
  let trips = 0
  const cache = embedded({
    request: () => trips++,
    build() {
      if (trips === 1) throw Error('broken payload')
      return { dispose() {} }
    },
  })
  const [a] = await mount(cache)
  cache.want(a, 1)
  assert.equal(cache.advance().failed, 1)
  cache.retry()
  const [b] = await mount(cache)
  const fresh = cache.want(b, 1)
  assert.equal(cache.advance().failed, 0)
  assert.equal(trips, 2)
  assert.ok(fresh.value)
  cache.clear()
})

test('an optional detail can be evicted and decoded again while the base remains available', async () => {
  const store = new Map()
  const { tiles } = publish((name, data) => store.set('./' + name, data), [{
    id: 'doorway', origin: [12, 12], heading: 0, floor: 0,
    recipe: group => group('skin', function jamb({ make }) {
      make.box(STEEL, 1, 3, 0, 6, 1, 2, 0x482e35)
      make.detail(.01, () => make.box(STEEL, 1, 1.1, 2, 2.1, 0, .1, 0xe3aa31))
    }),
  }])
  const [owner] = tiles
  const raw = gunzipSync(store.get(owner.url))
  const [base, extra] = geometry(owner, raw)[0].pages
  assert.equal(base.tier, 0)
  assert.ok(extra.tier && extra.data)
  assert.equal(owner.memory, owner.baseMemory)
  const cache = pool({
    capacity: owner.memory + extra.memory, decode: geometry,
    fetch: async page => gunzipSync(store.get(page.url)),
  })
  const [a, b] = await mount(cache, owner)
  const solid = cache.want(a, 0)
  const trim = cache.want(b, 1)
  assert.equal(cache.advance(Infinity).memory, owner.memory + extra.memory)
  assert.ok(!a.data && !solid.data && !trim.data)
  assert.equal(b.data.length, b.data.buffer.byteLength)
  assert.ok(solid.value.isBufferGeometry && trim.value.isBufferGeometry)
  cache.begin()
  cache.want(owner, 0)
  cache.want(a, 0)
  assert.equal(cache.advance().memory, owner.memory)
  assert.equal(trim.value, null)
  const restored = cache.want(b, 1)
  assert.equal(cache.advance().uploads, 1)
  assert.ok(restored.value.isBufferGeometry && solid.value.isBufferGeometry)
  cache.clear()
})

test('retain expensive tile products through idle time, with eviction under pressure', async () => {
  const cache = pool({ capacity: 6, idle: 5, decode: () => ({}) })
  const events = []
  function want(url, memory) {
    cache.begin()
    const entry = cache.want({ url, memory, data: new Uint8Array([7]) }, 0)
    cache.advance()
    return entry
  }
  const a = want('a', 4)
  function retain() {
    return retainedResource(a, 'plate', () => ({ dispose: () => events.push('evicted') }))
  }
  const plate = retain()
  want('b', 2)
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(want('a', 4), a)
  assert.equal(retain(), plate)
  assert.equal(cache.stats().memory, 6)
  assert.equal(cache.inventory().idle, 1)
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(cache.inventory().idle, 0)
  assert.equal(cache.stats().memory, 4)
  want('c', 2)
  assert.deepEqual(events, [])
  want('d', 6)
  assert.deepEqual(events, ['evicted'])
  assert.equal(cache.stats().memory, 6)
  assert.notEqual(want('a', 4), a)
  cache.clear()
})

test('a context loss frees every tile product once before reuse', () => {
  const cache = pool({ capacity: 20, decode: () => ({}) })
  cache.begin()
  const entry = cache.want({ memory: 10, url: 'q', data: new Uint8Array([1]) }, 0)
  cache.advance()
  const disposed = []
  const resource = key => retainedResource(entry, key, () => ({ dispose: () => disposed.push(key) }))
  const first = resource(1)
  resource(2)
  cache.releaseGraphics()
  assert.deepEqual(disposed, [1, 2])
  assert.notEqual(resource(1), first)
  cache.clear()
  assert.deepEqual(disposed, [1, 2, 1])
})
