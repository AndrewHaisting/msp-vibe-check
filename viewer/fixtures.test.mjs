import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Frustum, PerspectiveCamera, Vector3 } from 'three'
import { lampGrid } from '../scene/library/lamp-grid.js'
import { guardClearance } from '../scene/library/bulkhead.mjs'
import graco from '../scene/places/graco/recipe.mjs'
import { cell, decodeManifest, encodeManifest } from '../scene/engine/manifest.js'
import { assemble } from '../scene/engine/mesh.js'
import { poseTable } from '../scene/engine/poses.js'
import { author } from '../scene/engine/author.mjs'
import tyler from '../scene/places/tyler/recipe.mjs'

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
  const items = cell([0, 50, 100].flatMap(x => [x, 0, 0, 1, 1, 0, 0, 0]), [{}], 'example')
  const mesh = assemble({ size: 1, error: .01 }, new BoxGeometry(), undefined, items)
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

test('an about-face keeps the species and disk tint of each visible plant', () => {
  const items = cell([0, 0, -5, 1, 1, 0, 0, 0, 0, 0, 6, 1, 1, 0, 0, 1],
    [{ species: 'susan', disk: 0x391a16 }, { species: 'oxeye', disk: 0xdf8322 }], 'rays')
  const table = poseTable([{ cells: [items], size: .78 }])
  const mesh = assemble({ size: .78, error: .08, surface: 'plant' }, new BoxGeometry(), undefined, items)
  const camera = new PerspectiveCamera(62, 1, .1, 100)
  for (const i of [0, 1, 0]) {
    camera.rotation.y = Math.PI * i
    camera.updateMatrixWorld()
    const clip = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse)
    mesh.userData.filter(camera.position, 1000, new Frustum().setFromProjectionMatrix(clip))
    assert.equal(mesh.count, 1)
    assert.deepEqual(mesh.userData.item(0), items.item(i))
    const start = mesh.geometry.attributes.placement.array[0] * 8
    assert.equal(table.image.data[start + 2], items.item(i).at[2])
    assert.equal(table.image.data[start + 7], items.item(i).disk)
  }
  table.dispose()
})

test('close mounts stay in the camera grid even when brighter lamps own the lighting cell', () => {
  const lamps = Array.from({ length: 10 }, () => [[4, 15, 4], 0xff0000, 10, 3])
  for (const h of [14.62, 15, 15.38]) for (let i = -7; i <= 7; i++)
    lamps.push([[4 + i * .242, h, 4.29], 0xffffff, .1, 3, [0, 0, 1], -2, 3.5, [.29, .076, .056, .15]])
  const { contacts, cells, advance } = lampGrid([0, 0, 8, 8], lamps)
  while (advance()) {}
  assert.equal(cells.image.data.some(id => id > 10), false)
  const { map, corner, update } = contacts
  const { data, width } = map.image
  function nearest(x, y, z) {
    const a = Math.floor((x - corner.x) * corner.w)
    const b = Math.floor((y - corner.y) * corner.w)
    const c = Math.floor((z - corner.z) * corner.w)
    const offset = ((c * width + b) * width + a) * 4
    return Array.from(data.subarray(offset, offset + 4))
  }
  for (const x of [3.49, 3.51, 4.49, 4.51, 4.49]) {
    update(new Vector3(x, 15, 4.6))
    for (const sign of [-1, 1])
      assert.ok(nearest(4 + sign * .08, 15, 4).includes(33))
  }
  const version = map.version
  update(new Vector3(4.48, 15, 4.6))
  assert.equal(map.version, version)
  update(new Vector3(4, 150, 4.6))
  assert.equal(corner.w, 0)
  assert.equal(map.version, version)
})

test('stacked floors do not evict each other from the light list', () => {
  const lamps = Array.from({ length: 32 }, (_, i) => [[2, 9 + Math.floor(i / 8) * 4, 2], 0xff0000, 5, 15])
  const grid = lampGrid([0, 0, 8, 4], lamps)
  while (grid.advance()) {}
  assert.deepEqual(grid.levels.toArray(), [7, 4, 4, 1])
  const selected = grid.cells.image.data
  for (let i = 0; i < 4; i++) {
    const ids = new Set([...selected.subarray(i * 16, i * 16 + 8)])
    assert.equal(ids.size, 8)
    assert.ok([...ids].every(id => Math.floor((id - 1) / 8) === i))
  }
})

test('sparse tall lights occupy bounded storage and a dark block still has a valid lookup', () => {
  for (const lamps of [[], [[[1, -10, 1], 0xffffff, 4, 5], [[1, 300, 1], 0xffffff, 4, 5]]]) {
    const grid = lampGrid([0, 0, 448, 480], lamps)
    while (grid.advance()) {}
    assert.ok(grid.cells.image.height <= 2048)
    assert.ok(grid.cells.image.data.byteLength <= 120000 * 32)
    assert.ok(grid.levels.toArray().every(Number.isFinite))
    assert.ok(grid.cells.image.data.every(id => id <= lamps.length))
  }
})

test('Graco retains the July observation and removes spent flowers from picking and shadows', () => {
  const { placements, flora } = author(graco)
  const flowers = placements.filter(p => p.model === 'rays')
  const { body } = encodeManifest({ flora, placements: flowers, fixtures: [], pages: [{ model: 'rays', size: .78, reach: 1 }] })
  for (const month of [5, 7, 10, 12]) {
    const { groups, pages } = decodeManifest(body, month)
    const wanted = flowers.filter(p => month === 7 || month === 10 && p.species === 'susan')
    const visible = (groups.get('rays')?.cells ?? []).flatMap(c => Array.from({ length: c.length }, (_, i) => c.item(i)))
    assert.equal(pages.length, Number(wanted.length > 0))
    assert.deepEqual(visible.map(p => p.seed).sort(), wanted.map(p => p.seed).sort())
    if (month === 7) assert.ok(visible.some(p => p.observation?.url.endsWith('/53010624')))
  }
})
