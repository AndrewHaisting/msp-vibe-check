import test from 'node:test'
import assert from 'node:assert/strict'
import { packBuildings } from '../scene/engine/pack-buildings.mjs'
import { expandBuildings } from '../scene/engine/unpack-buildings.js'
import { publish } from '../scene/engine/world.mjs'
import { definePlace } from '../scene/places/define.mjs'
import { site as post } from '../scene/places/main-post-office/recipe.mjs'
import { site as bank } from '../scene/places/wells-fargo-center/recipe.mjs'
import { site as ids } from '../scene/places/ids-center/recipe.mjs'
import { site as east } from '../scene/places/falls-and-pinnacle/recipe.mjs'
import { site as loop } from '../scene/places/north-loop-roofs/recipe.mjs'

const wire = input => JSON.parse(JSON.stringify(input))

test('survey packets preserve every coordinate, source, ordering and charge at three grid sizes', () => {
  const corner = definePlace({ id: 'corner', origin: [-335, -417], floor: -2 }, {
    skin({ make }) {
      make.block([[1, 1], [9, 1.5], [4, 6]], -2, 7.5, 2, 0x332211)
      make.block([[1, 1], [4, 1], [Math.PI, 2.7]], 7.5, 14.2, 1.5, 0x223344, 0, true)
    },
  })
  for (const width of [96, 128, 192]) {
    const { tiles } = publish(() => {}, [corner, post, bank, ids, east, loop], undefined, new Map(), width)
    const first = tiles.find(tile => tile.layers.includes('corner'))
    assert.equal(first.blocks.length, 2)
    assert.ok(tiles.some(tile => tile.blocks?.some(block => block.shadowOnly)))
    assert.ok(tiles.some(tile => tile.blocks && tile.resident))
    assert.ok(tiles.some(tile => tile.blocks && tile.url))
    const catalog = [{ key: '4,23' }, first, { key: '9,22' }, ...tiles.filter(t => t !== first), { key: '8,22' }]
    const packed = wire(packBuildings(catalog))
    assert.ok(packed[0].length < catalog.length)
    assert.ok(!packed[0].some(tile => tile.key === first.key))
    const expanded = expandBuildings(...packed)
    assert.deepEqual(expanded, wire(catalog))
    assert.deepEqual(expanded.map(t => JSON.stringify(t.blocks)), catalog.map(t => JSON.stringify(t.blocks)))
  }
})

test('an adjacent survey can hide the context separately and leave its original bounds', () => {
  const block = { owner: 'library', path: [[5, 1], [5, 2], [4, 2]], base: 4, top: 7.6, floors: 1,
    tint: 0x873233, kind: 12, raised: false, shadowOnly: false, source: 'scene/places/library/recipe.mjs:10', edge: 'school' }
  const tiles = [{ key: '0,0', clip: [0, 0, 128, 128], layers: ['school', 'library'],
    bounds: [1, 1, 1, 12, 18, 12], type: 'tile', blocks: [block] }]
  assert.deepEqual(expandBuildings(...wire(packBuildings(tiles))), tiles)
  const empty = [{ key: '2,4' }]
  assert.deepEqual(expandBuildings(...wire(packBuildings(empty))), empty)
})
