import assert from 'node:assert/strict'
import { test } from 'node:test'
import { author } from '../scene/engine/author.mjs'
import { publish } from '../scene/engine/world.mjs'
import { closeDeck, crossingHeight, embankment, surveyDecks, walkingDeck } from '../scene/geography/floors.js'
import { first } from '../scene/geography/parkway.js'
import { parkFloor } from '../scene/geography/parkway-grade.js'
import { wall } from '../scene/geography/west-bank.js'
import { site } from '../scene/places/west-river-wall/recipe.mjs'

test('the cap between Rice and the promenade keeps its shoulders and stops at the lower walk', () => {
  const { primitives } = author(site.recipe, site)
  const count = surface => primitives.filter(p => p.layout.surface === surface).length
  assert.equal(count('stoneTrim'), 224)
  assert.equal(count('mortarBand'), 5)
  assert.equal(count('wallPost'), 78)
  assert.equal(count('wallLantern'), 5)
  assert.ok(primitives.every(p => p.layout.cast === 'directional' && p.layout.reflect === 'scaled'))
  for (const size of [64, 128, 192]) {
    const { tiles } = publish(() => {}, [site], undefined, undefined, size)
    surveyDecks(tiles.toReversed())
    for (const x of [-169.4, -145.1, -128.0001, -128, -127.9999, -125.7, -101.2, -87.3, first - .00001]) {
      for (const d of [-4.9, -3.45, -.96, 0, .58, .6, 1.17, 2.43, 4.1]) {
        const expected = 3.245 - Math.max(0, -d - .96, d - .58) * 1.07
        assert.ok(Math.abs(embankment(x, wall(x) + d) - expected) < 1e-8)
      }
    }
    assert.equal(embankment(first, 173), -Infinity)
    assert.equal(embankment(-169.40001, 174.3), -Infinity)
    assert.equal(parkFloor(first, 173), 3.1)
    surveyDecks([])
  }
})

test('a clipped deck owns the lower two coordinate edges in each walking mode', () => {
  const strip = [[[0, 2, 0], [2, 2, 0]], [[0, 2, 2], [2, 2, 2]]]
  const build = options => author(group => group('skin', ({ make }) => make.deck(strip, options)))
  for (const clip of [false, [1, 0], [1, 1, 2, 1], [0, 0, NaN, 1], [1, 0, 0, 1]])
    assert.throws(() => build({ clip }), /deck clip/)
  for (const [mode, fn] of [[{}, closeDeck], [{ walkOnly: true }, walkingDeck],
    [{ above: 1.7 }, crossingHeight], [{ solid: true }, embankment]]) {
    const { decks } = build({ ...mode, clip: [.5, .5, 1.5, 1.5] })
    surveyDecks([{ decks }])
    assert.equal(fn(.5, .5, 2), 2)
    assert.equal(fn(1.5, .5, 2), -Infinity)
    assert.equal(fn(.5, 1.5, 2), -Infinity)
    assert.equal(fn(.49, .51, 2), -Infinity)
    assert.equal(fn(.51, .49, 2), -Infinity)
    surveyDecks([])
  }
})
