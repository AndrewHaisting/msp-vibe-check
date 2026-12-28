import { test } from 'node:test'
import assert from 'node:assert/strict'
import { definePlace } from '../scene/places/define.mjs'
import { plantingPlan } from '../scene/engine/landscape.js'
import { publish } from '../scene/engine/world.mjs'
import { site as lowry } from '../scene/places/lowry-avenue-bridge/recipe.mjs'

function bridge({ make }) {
  const main = make.sections()
  main.box(0x444444, 0, 10, 0, 11, .75, 440)
  main.shadow(11, 10)
  const branch = make.sections({ survey: [-128, 384, 3, -4] })
  branch.box(0x555555, 0, 8, 0, 8, .5, 125)
  branch.shadow(8, 8)
}

test('the river sees each span once even when decks straddle several tiles and use different axes', () => {
  const site = definePlace({ id: 'viaduct', origin: [0, 0], heading: Math.atan2(-4, 3), floor: 10 }, { skin: bridge })
  for (const side of [64, 128, 192]) {
    const catalog = publish(() => {}, [site], undefined, undefined, side)
    const { bridges } = plantingPlan({ ...catalog, tiles: catalog.tiles.toReversed() })
    assert.equal(bridges.length, 2)
    const [main, branch] = bridges.sort((a, b) => b.x - a.x)
    assert.equal(main.width, 11)
    assert.equal(main.height, 10)
    assert.equal(main.x, 0)
    assert.equal(main.z, 0)
    assert.ok(Math.abs(main.dx + .8) < 1e-12 && Math.abs(main.dz - .6) < 1e-12)
    assert.deepEqual(branch, { x: -128, z: 384, dx: .6, dz: -.8, width: 8, height: 8 })
  }
})

test('Lowry retains both the arch and the outboard flared walk above the channel', () => {
  const catalog = publish(() => {}, [lowry])
  const [bridge] = plantingPlan(catalog).bridges
  const { extent } = catalog.sites[0]
  assert.equal(bridge.width, 31.6)
  assert.equal(bridge.height, 12.87)
  assert.ok(catalog.tiles.length > 4)
  assert.ok(catalog.tiles.some(t => t.bounds[4] > 46))
  assert.ok(extent[0] < -23 && extent[0] + extent[2] > 23)
  assert.ok(extent[1] + extent[3] >= 346)
})
