import test from 'node:test'
import assert from 'node:assert/strict'
import { publish } from '../scene/engine/world.mjs'
import { site } from '../scene/places/promenade-trees/recipe.mjs'
import { pathTree } from '../scene/library/path-tree.js'
import survey from '../scene/geography/allee.json' with { type: 'json' }

test('each surveyed stem, branch and tip survives a grid change as a whole tree', () => {
  for (const width of [64, 128, 192]) {
    const { tiles, programs } = publish(() => {}, [site], undefined, new Map(), width)
    const recorded = new Set()
    assert.ok(programs.includes('shape/color/spray'))
    assert.ok(programs.includes('shape/mesh/treeBark'))
    for (const { trees, clip: [x, z, u, v], bounds } of tiles) {
      for (const { form, origin, data, seed, source, owner } of trees) {
        assert.deepEqual([form, origin, data], survey[seed])
        assert.ok(!recorded.has(seed))
        recorded.add(seed)
        assert.equal(owner, site.id)
        assert.match(source, /promenade-trees\/recipe\.mjs:\d+/)
        assert.ok(origin[0] >= 100 * x && origin[0] < 100 * u)
        assert.ok(origin[2] >= 100 * z && origin[2] < 100 * v)
        for (let i = 0; i < 3; i++) {
          assert.ok(origin[i] >= 100 * bounds[i] - 50)
          assert.ok(origin[i] < 100 * bounds[3 + i])
        }
      }
    }
    assert.equal(recorded.size, survey.length)
  }
})

test('changing tree storage preserves the measured crown and the clearance around the path', () => {
  const { tiles } = publish(() => {}, [site])
  const counts = { leaves: 0, individual: 0, rock: 0, twig: 0, taper: 0, shoot: 0, fine: 0, coarse: 0 }
  for (const tile of tiles) for (const tree of tile.trees) {
    const growth = pathTree(tree)
    for (const field of ['rock', 'twig', 'taper', 'shoot', 'leaves']) counts[field] += growth[field].length
    for (const field of ['fine', 'coarse']) counts[field] += growth[field].index.count / 3
    for (const leaf of growth.leaves) {
      if (leaf.individual) counts.individual++
      for (let i = 0; i < 3; i++) {
        const x = leaf.matrix.elements[12 + i]
        assert.ok(x > tile.bounds[i] && x < tile.bounds[3 + i])
      }
    }
  }
  assert.deepEqual(counts, { leaves: 28369, individual: 752, rock: 486, twig: 4055,
    taper: 1094, shoot: 5375, fine: 47620, coarse: 4956 })
})
