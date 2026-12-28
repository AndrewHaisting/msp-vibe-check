import { Vector3, Raycaster } from 'three'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { definePlace } from '../scene/places/define.mjs'
import { plantingPlan } from '../scene/engine/landscape.js'
import { pickMeadow } from '../scene/library/pick-meadow.js'
import { pave } from '../scene/library/pave.mjs'
import { walkMargins, trailheads } from '../scene/geography/walks.mjs'
import { verge } from '../scene/library/verge.js'
import { publish } from '../scene/engine/world.mjs'

test('order and planting lines survive changes to tile and publication order', () => {
  function bed(id, plantingOrder) {
    return definePlace({ id, origin: [0, 0], floor: 1, plantingOrder }, {
      skin({ landscape }) {
        landscape.clear({ x: -2, z: -2 }, { x: 3, z: 4 }, .51)
        for (const x of [-201, 0, 250, 1]) {
          landscape.tree(x, 1.5, -1, 4, 1)
          landscape.garden(x, 0, .5, 2)
          landscape.grass(x, 1, .56, 1)
        }
      },
    })
  }
  for (const side of [64, 128, 192]) {
    const catalog = publish(() => {}, [bed('north', 2), bed('south', 1)], undefined, undefined, side)
    const clears = []
    const plan = plantingPlan({ ...catalog, tiles: catalog.tiles.toReversed() }, (...args) => clears.push(args))
    assert.deepEqual(clears, Array(2).fill([{ x: -2, z: -2 }, { x: 3, z: 4 }, .51]))
    for (const group of [plan.gardens, plan.grasses, plan.plantings]) {
      assert.deepEqual(group.map(r => r.owner.site), [...Array(4).fill('south'), ...Array(4).fill('north')])
      assert.deepEqual(group.map(r => r.data[0]), [-201, 0, 250, 1, -201, 0, 250, 1])
      assert.ok(group.every(r => r.owner.source.endsWith('skin')))
    }
    assert.equal(catalog.tiles.every(t => !t.url), true)
  }
})

test('each path owns precisely its enrolled margins and keeps the same roots on a different grid', () => {
  const id = 'boom-promenade'
  const site = definePlace({ id, origin: trailheads[id], floor: 1 }, { skin: function path(context) {
    pave(context, id)
  } })
  const expected = walkMargins(id).map(([, a, b]) => [a.x, a.z, b.x, b.z])
  assert.ok(expected.length > 0)
  let first
  for (const side of [64, 128, 192]) {
    const catalog = publish(() => {}, [site], undefined, undefined, side)
    const plan = plantingPlan(catalog)
    const grass = verge(() => 0)
    const segments = []
    plan.borders((a, b, h, bloom, owner) => {
      assert.equal(owner.site, id)
      assert.ok(owner.source.endsWith('path'))
      assert.equal(owner.tile, [Math.floor((a.x + b.x) / 2 / side), Math.floor((a.z + b.z) / 2 / side)].join(','))
      segments.push([a.x, a.z, b.x, b.z])
      grass.edge(a, b, h, bloom, owner)
    })
    assert.deepEqual(segments, expected)
    const poses = new Float32Array(6 * 3100)
    const owners = []
    const { count } = grass.collect(-730, 63, poses, Infinity, owners)
    assert.ok(count > 0)
    assert.equal(count, owners.length)
    assert.ok(owners.every(owner => owner.site === id))
    first ??= poses
    assert.deepEqual(poses, first)
  }
})

test('the picker follows the tip in bloom and ignores a dormant flower head', () => {
  const ray = new Raycaster(new Vector3(.15, 3, .15), new Vector3(0, -1, 0))
  const mesh = { geometry: { instanceCount: 1 } }
  const shape = [0, 1.3, 0, 0, 1.3, .6, .6, 1.3, 0]
  const owner = { tile: '0,0', site: 'trail', source: 'scene/places/trail/recipe.mjs:9 · walk' }
  function pick(month, height) {
    const hits = []
    pickMeadow(ray, hits, mesh, [0, 0, 0, height, 1, 0], shape, [owner], 0, month)
    return hits[0]?.detail
  }
  assert.equal(pick(5, .5), undefined)
  assert.equal(pick(6, -.5), undefined)
  assert.equal(pick(6, .5).source, owner.source)
  assert.equal(pick(10, .5).tile, '0,0')
})
