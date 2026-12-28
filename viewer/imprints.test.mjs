import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { site } from '../scene/places/bronze-water-creatures/recipe.mjs'
import { imprintBook } from '../scene/engine/imprints.js'
import { publish } from '../scene/engine/world.mjs'
import { readTile } from '../scene/engine/packet.js'
import { readShape } from '../scene/engine/shapes.js'

function sculptureWalk(width) {
  const packets = new Map()
  const { tiles } = publish((key, data) => packets.set(key, data), [site], undefined, new Map(), width)
  const read = page => gunzipSync(packets.get(page.url.slice(2)))
  return {
    read, layers: tiles.map(tile => ({ key: tile.key, ...readTile(read(tile))[0] })),
  }
}

test('each small bronze projects its middle geometry onto the seat once at any grid width', () => {
  for (const width of [96, 128, 192]) {
    const { layers, read } = sculptureWalk(width)
    const stamps = layers.flatMap(layer => layer.imprints)
    assert.equal(stamps.length, 16)
    assert.equal(stamps.filter(s => s.data.trail && s.data.tip).length, 4)
    assert.equal(new Set(stamps.map(s => s.pattern.url)).size, 4)
    for (const layer of layers) {
      const levels = new Map()
      for (const page of layer.pages) {
        assert.ok(page.sources.every(s => /recipe\.mjs:\d+/.test(s)))
        if (!levels.has(page.variant)) levels.set(page.variant, [])
        levels.get(page.variant).push(page)
      }
      const medium = new Set()
      for (const entries of levels.values()) {
        assert.equal(entries.length, 3)
        assert.ok(entries.every(p => p.count === entries[0].count))
        const [close, middle, far] = entries.sort((a, b) => a.range - b.range)
        assert.ok(close.range < middle.range && middle.range < far.range)
        medium.add(middle.pattern.url)
      }
      for (const { surface, origin, pattern } of layer.imprints) {
        assert.equal(surface, 'seatStone')
        assert.equal(layer.key, Math.floor(origin[0] / width) + ',' + Math.floor(origin[2] / width))
        assert.ok(medium.has(pattern.url))
        assert.ok(readShape(pattern, read(pattern)).index.count > 0)
      }
    }
  }
})

test('delayed model data, eviction and local edits leave one set of impressions', () => {
  const { layers, read } = sculptureWalk(128)
  const marks = []
  const book = imprintBook({ seatStone: { imprints: {
    plot: origin => marks.push(origin), reset: () => { marks.length = 0 },
  } } })
  const idle = { begin: () => true }, busy = { begin: () => false }
  const entries = new Map()
  const pool = {
    want(pattern) {
      if (!entries.has(pattern.url)) entries.set(pattern.url, { value: readShape(pattern, read(pattern)) })
      return entries.get(pattern.url)
    },
  }
  const step = layer => {
    const job = book.job(layer, layer.imprints)
    job.select(pool, 20)
    return job
  }
  for (const layer of layers) {
    const job = step(layer)
    const entry = pool.want(layer.imprints[0].pattern)
    entry.blocked = true
    assert.ok(job.update(idle))
    entry.blocked = false
    assert.equal(job.update(busy), false)
    assert.ok(job.update(idle))
    assert.ok(step(layer).update(idle))
  }
  assert.equal(marks.length, 16)
  const before = marks.slice()
  const jobs = layers.map(step)
  book.reset()
  assert.equal(marks.length, 0)
  for (const job of jobs) {
    job.select(pool, 300)
    job.update(idle)
  }
  assert.equal(marks.length, 0)
  for (const job of jobs) {
    job.select(pool, 0)
    job.update(idle)
  }
  assert.deepEqual(marks, before)
})
