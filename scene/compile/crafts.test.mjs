import assert from 'node:assert/strict'
import test from 'node:test'
import { inflateSync } from 'node:zlib'
import { renumber, workshop } from './crafts.js'
import { png } from './png.js'
import { byLayer } from './pack.js'
import { stride } from './soup.js'
import { CRAFTED, WATER, layers } from '../library/finishes.js'

test('a frame shares finishes and helper code between identical crafts', () => {
  const crafts = [], craft = workshop(crafts)({ origin: [1, 2, 3] })
  const first = craft({ helpers: ['float one(){ return 1.; }'], coat: 'a', textures: { spill: { width: 1 } } })
  assert.deepEqual(craft({ helpers: ['float one(){ return 1.; }'], coat: 'a' }), first)
  assert.deepEqual(craft({ coat: 'b' }), { finish: CRAFTED, seed: 1 })
  assert.equal(crafts[0].helpers.length, 1)
  assert.deepEqual(Object.keys(crafts[0].textures), ['spill'])
})

test('places keep their own crafts when the city joins them', () => {
  const traits = new Uint8Array(stride * 2)
  traits[8] = CRAFTED + 1
  traits[stride + 8] = 4
  renumber(traits, stride, 3)
  assert.equal(traits[8], CRAFTED + 4)
  assert.equal(traits[stride + 8], 4)
})

test('crafted surfaces cast shadows because water is always packed last', () => {
  const traits = new Uint8Array(stride * 9)
  for (const [corner, finish] of [WATER, CRAFTED + 2, 0].entries()) for (let i = 0; i < 3; i++) traits[(corner * 3 + i) * stride + 8] = finish
  const groups = byLayer(Uint32Array.from({ length: 9 }, (_, i) => i), traits)
  assert.deepEqual(groups.map(g => g.layer), [0, layers.length + 2, layers.indexOf('water')])
})

test('baked light survives the picture file', () => {
  const data = Uint8Array.from([10, 200, 30, 5, 90, 255]), file = png({ width: 3, height: 2, channels: 1, data })
  const start = file.indexOf('IDAT') + 4, raw = inflateSync(file.subarray(start, start + file.readUInt32BE(start - 8)))
  const rows = [raw.subarray(1, 4), raw.subarray(5, 8)]
  assert.deepEqual([...rows[0], ...rows[1].map((v, i) => v + rows[0][i])], [...data])
})
