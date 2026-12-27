import assert from 'node:assert/strict'
import { test } from 'node:test'
import { species } from '../../library/species.js'
import { ring } from '../../tyler/ring.js'
import { besideRoads, matchCrowns, streetTrees } from './street-trees.js'

test('every recorded street tree has a known species, a plausible height and a place inside the modeled area', () => {
  assert.ok(streetTrees.length > 50)
  for (const { kind, x, z, height, observed } of streetTrees) {
    assert.ok(species[kind]?.scientificName && observed, kind)
    assert.ok(height >= species[kind].height[0] && height <= species[kind].height[1], `${kind} ${height}`)
    assert.ok(x > ring.left && x < ring.right && z > ring.top && z < ring.bottom)
  }
})

test('a scanned crown beside a recorded tree gives it its height and is not planted twice', () => {
  const [first] = streetTrees, crown = [first.x + 1, first.z, 12.3], other = [first.x + 60, first.z + 60, 8]
  const { planted, rest } = matchCrowns([crown, other])
  assert.equal(planted[0].height, 12.3)
  assert.equal(planted[0].kind, first.kind)
  assert.deepEqual(rest, [other])
})

test('recorded trees stand beside the roads, not on them', () => {
  for (const { x, z } of streetTrees) {
    const moved = besideRoads(x, z)
    assert.ok(Math.hypot(moved.x - x, moved.z - z) < .5, `${x}, ${z}`)
  }
})
