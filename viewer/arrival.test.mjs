import test from 'node:test'
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { packRows } from '../scene/engine/pack-rows.mjs'
import { expandRows, field } from '../scene/engine/survey-rows.js'
import { openingRecords, openingAssets } from '../scene/engine/arrival.js'
import { pool } from '../scene/engine/pool.js'

test('catalog rows preserve exact heights, footprints, strings and sparse records', () => {
  const data = [null, true, false, -10, -11, 169, 170, 1.005, 9.0039, 1e-6, Math.PI, -Math.PI, 2 ** 35]
  const strip = Array.from({ length: 75 }, (_, i) => [i - 19, data[i % data.length]])
  const rows = Array.from({ length: 1250 }, (_, i) => ({ key: String(i) }))
  rows[0].land = { strip, floor: Math.PI, name: 'A\u2028橋<', active: false }
  rows[16].light = [data, data, strip]
  rows[1100].decks = [{ y: -Math.PI }, { y: 1e-6 }]
  rows[1100].bounds = [-1e9, 0, 0, .1, 50, 1e9]
  rows[1249].rowLights = []
  const input = structuredClone(rows)
  const wire = packRows(input)
  assert.deepEqual(input, rows)
  assert.equal(wire[0][1100].bounds, undefined)
  assert.deepEqual(expandRows(...JSON.parse(JSON.stringify(wire))), rows)
})

test('catalog rows reject broken coordinates, skipped records and invalid dictionary entries', () => {
  const expand = (bytes, tail = []) => expandRows([{}], [], Buffer.from(bytes).toString('base64'), Buffer.from(tail).toString('base64'))
  for (const bytes of [[0, 1], [1, 1, 0], [0, 0], [0, 1, field.reference, 0], [0, 1, field.text, 1],
    [0, 1, field.double], [0, 1, 15], [128, 128, 128, 128, 128, 0]]) {
    assert.throws(() => expand(bytes), /survey/)
  }
  assert.throws(() => expand([], [1]), /coordinate/)
  assert.throws(() => expand([], Array(8).fill(0)), /coordinate/)
  assert.throws(() => packRows([{ light: [Infinity] }]), /number/)
})

function packet(rows, data) {
  const header = Buffer.from(JSON.stringify(rows))
  const size = Buffer.alloc(4)
  size.writeUInt32LE(header.length)
  return Buffer.concat([size, header, Buffer.from(data)])
}

test('the arrival packet and the self-contained viewer produce the same pages', async () => {
  const tiles = [['./first', 3], ['./profile', 2]]
  const bytes = packet(tiles, [42, 2, 4, 1, 3])
  const packed = body => gzipSync(body).toString('base64')
  const embedded = { './opening': packed(bytes), './first': packed(Buffer.from([42, 2, 4])), './profile': packed(Buffer.from([1, 3])) }
  const pages = await openingAssets('./opening', embedded)
  assert.deepEqual(pages, await openingAssets(tiles.map(([url]) => url), embedded))
  assert.deepEqual([...pages.get('./first')], [42, 2, 4])
  assert.equal(pages.get('./profile').buffer.byteLength, 2)
  assert.equal(await openingAssets(null, embedded), undefined)
  assert.equal(await openingAssets('./missing', embedded), null)
  assert.equal(await openingAssets('./first', embedded), null)
  for (const body of [bytes.subarray(0, 2), bytes.subarray(0, 10), bytes.subarray(0, -1),
    packet([['a', 1], ['a', 1]], [1, 2]), packet([['b', 1]], [1, 2]), packet([['b', 0]], [])])
    assert.throws(() => openingRecords(body), /opening/)
})

test('opening resources observe the memory limit and normal fetching resumes even for a large resource', async () => {
  const requests = []
  const cache = pool({ capacity: 20, windowBytes: 4, fetch: async page => {
    requests.push(page.url)
    return new Uint8Array([1])
  }, decode: (page, bytes) => ({ value: bytes[0] }) })
  const pages = ['a', 'b', 'c', 'd'].map((url, i) => ({ url, memory: 6, bytes: i === 1 ? 9 : 4 }))
  cache.begin()
  const wanted = pages.map((p, i) => cache.want(p, i))
  const opening = new Map([['a', new Uint8Array([93])], ['d', new Uint8Array([73])]])
  const first = cache.advance(Infinity, opening)
  assert.equal(first.uploads, 1)
  assert.equal(first.skippedRequired, 1)
  assert.equal(wanted[0].value.value, 93)
  assert.equal(requests.length, 0)
  cache.advance()
  assert.deepEqual(requests, ['b'])
  await new Promise(resolve => setImmediate(resolve))
  cache.advance()
  assert.deepEqual(requests, ['b', 'c'])
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(cache.advance().memory, 18)
  assert.equal(wanted[3].value, undefined)
  cache.clear()
})
