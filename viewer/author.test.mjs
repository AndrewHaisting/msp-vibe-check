import { preparePlace } from '../scene/engine/tiles.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { author } from '../scene/engine/author.mjs'
import { definePlace } from '../scene/places/define.mjs'
import { site } from '../scene/places/stone-arch/recipe.mjs'
import { atStone, lamps } from '../scene/geography/stone-track.js'

test('a recipe can position a world survey point in a rotated district without changing elevation', () => {
  function* plant({ local, make }) {
    yield
    make.place('shrub', local([20, 4.32, 15]), .8)
  }
  const { recipe } = definePlace({ origin: [10, 20], heading: Math.PI / 2 }, { foliage: plant })
  const { placements: [{ at }] } = author(recipe)
  assert.deepEqual(at.map(v => +v.toFixed(5)), [5, 4.32, 10])
})

test('the promenade standards and pools stay aligned through the curved approach and wider truss', () => {
  const { fixtures, placements } = author(site.recipe, site)
  const poles = placements.filter(item => item.model === 'lampStandard')
  assert.equal(poles.length, lamps.length)
  assert.equal(fixtures.length, lamps.length)
  for (const [i, s] of lamps.entries()) {
    const { point, width } = atStone(s)
    const side = i % 2 ? -1 : 1
    assert.deepEqual(poles[i].at, site.recipe.local(point((width - .719) * side)))
    assert.deepEqual(fixtures[i][0], site.recipe.local(point((width - 1.761) * side, 3.76)))
    assert.match(poles[i].source, /stone-arch\/recipe.mjs:\d+/)
  }
  assert.equal(site.extent, undefined)
  const [u, v, w, d] = preparePlace(site).record.site.extent
  for (const { at: [x, , z] } of placements) {
    assert.ok(x >= u && x <= u + w && z >= v && z <= v + d)
  }
})
