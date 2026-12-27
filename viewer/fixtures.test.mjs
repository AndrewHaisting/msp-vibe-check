import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, InstancedMesh, Vector3 } from 'three'
import { lampGrid } from '../scene/library/lamp-grid.js'
import { guardClearance } from '../scene/library/bulkhead.mjs'
import { cell } from '../scene/engine/manifest.js'
import { placeInstances } from '../scene/engine/instances.js'
import { author } from '../scene/engine/author.mjs'
import tyler from '../scene/tyler/recipe.mjs'

test('formed rails stay outside the pressed glass and patio sockets have room to hang', () => {
  assert.ok(guardClearance() >= .007)
  const { placements } = author(tyler)
  const bulbs = placements.filter(v => v.model === 'bistro')
  assert.equal(bulbs.length, 612)
  for (let i = 0; i < bulbs.length; i++) {
    const [x, y, z] = bulbs[i].at
    for (let j = i + 1; j < bulbs.length; j++) {
      const [u, h, v] = bulbs[j].at
      const distance = Math.hypot(x - u, z - v, Math.max(0, Math.abs(y - h) - .16))
      assert.ok(distance > .046)
    }
  }
})

test('a bright source beyond lamp 255 wins a slot and the next cell remains dark', () => {
  const lamps = Array.from({ length: 520 }, (_, i) => [[2, 0, 2], 0xff0000, 1 + i, 1])
  const grid = lampGrid([0, 0, 8, 4], lamps)
  let steps = 1
  while (grid.advance()) steps++
  assert.ok(steps > 1)
  assert.deepEqual([...grid.cells.image.data], [520, 519, 518, 517, 516, 515, 514, 513, 0, 0, 0, 0, 0, 0, 0, 0])
  assert.equal(grid.book.image.data[519 * 16 + 4], 520)
})

test('a nearby fastener can appear without submitting all copies on the block', () => {
  const mesh = new InstancedMesh(new BoxGeometry(), undefined, 3)
  const items = cell([0, 50, 100].flatMap(x => [x, 0, 0, 1, 1, 0, 0, 0]), [{}], 'example')
  placeInstances(mesh, items, { size: 1, error: .01 })
  const visit = x => mesh.userData.filter(new Vector3(x, 0, 0), 1000)
  visit(50)
  assert.equal(mesh.count, 1)
  assert.equal(mesh.userData.item(0).at[0], 50)
  visit(63)
  assert.equal(mesh.count, 1)
  visit(68)
  assert.equal(mesh.count, 0)
  visit(0)
  assert.equal(mesh.count, 1)
  assert.equal(mesh.userData.item(0).at[0], 0)
})
