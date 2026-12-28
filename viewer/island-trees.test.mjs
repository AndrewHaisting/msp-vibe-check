import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, MeshBasicMaterial, Quaternion, Scene, Vector3 } from 'three'
import { publish } from '../scene/engine/world.mjs'
import { plantingPlan } from '../scene/engine/landscape.js'
import { treePages, stemBatch } from '../scene/engine/stands.js'
import { residentTiles } from '../scene/engine/resident.js'
import { shapeSource } from '../scene/engine/shapes.js'
import { site as rice } from '../scene/places/rice-parkway-trees/recipe.mjs'
import { site as northern } from '../scene/places/nicollet-railroad-bank/recipe.mjs'
import { site as school } from '../scene/places/nicollet-island-grove/recipe.mjs'
import { site as southern } from '../scene/places/nicollet-pavilion-bank/recipe.mjs'
import { site as sign } from '../scene/places/nicollet-sign-bank/recipe.mjs'
import { site as power } from '../scene/places/water-power-park/recipe.mjs'
import grove from '../scene/geography/grove.json' with { type: 'json' }
import { walkCrowns, trailheads } from '../scene/geography/walks.mjs'
import crowns from '../scene/geography/crowns.json' with { type: 'json' }

test('the same measured limbs and root sequence cross different island grids', () => {
  const files = [rice, northern, school, southern, sign]
  let baseline
  for (const width of [64, 128, 192]) {
    const catalog = publish(() => {}, files.reverse(), undefined, undefined, width)
    const { fitted, stands } = plantingPlan(catalog)
    assert.deepEqual(fitted.map(({ data: [x, z, y, index, form, shape] }) =>
      [form, [x, y, z].map(n => Math.round(100 * n)), shape]), grove)
    assert.equal(fitted.length, 57)
    const roots = stands.map(({ data }) => data)
    assert.equal(roots.length, 919)
    assert.equal(roots.filter(r => r[2] < 5 && r[1] > 100).length, 18)
    assert.equal(new Set(roots.map(r => r[5])).size, roots.length)
    for (const { data: [x, z], owner } of [...stands, ...fitted]) {
      assert.equal(owner.tile, Math.floor(x / width) + ',' + Math.floor(z / width))
      assert.ok(owner.source.startsWith('scene/places/' + owner.site + '/recipe.mjs:'))
    }
    baseline ??= roots
    assert.deepEqual(roots, baseline)
  }
})

test('the infill survey includes all five candidates at the unpaved Water Power Park', () => {
  const list = Object.keys(trailheads).flatMap(walkCrowns).sort((a, b) => a[3] - b[3])
  assert.deepEqual(list.map(row => row.slice(0, 3)), crowns)
  const plan = plantingPlan(publish(() => {}, [power]), () => {})
  assert.equal(plan.crowns.length, 5)
  for (const { data, owner } of plan.crowns) {
    assert.equal(owner.site, power.id)
    assert.ok(owner.source.endsWith('alongPath'))
    assert.deepEqual(crowns[data[3]], data.slice(0, 3))
  }
})

test('the branch shuffle keeps instance hits on their source and counts a shared draw once', () => {
  const scene = new Scene()
  const resident = residentTiles([], [])
  const { register } = treePages(resident)
  const branches = stemBatch(), shape = new BoxGeometry()
  for (let i = 0; i < 24; i++) {
    branches.add(shape, new Vector3(i, 2, 4), new Vector3((i % 4 + .5) * .1, 1, 1), new Quaternion(), 0x806040,
      { tile: i % 2 ? '0,1' : '0,0', site: 'bank', source: 'row-' + i })
  }
  branches.finish(scene, new MeshBasicMaterial(), register)
  assert.equal(resident.cost.draws, 1)
  assert.equal(resident.cost.shadows, 24 * 12)
  assert.equal(resident.active.size, 2)
  const [mesh] = scene.children
  for (let i = 0; i < 24; i++) {
    const target = mesh.userData.source
    const hit = shapeSource(target.page, { object: mesh, instanceId: i, point: new Vector3() }, target)
    const x = mesh.instanceMatrix.array[16 * i + 12]
    assert.equal(hit.source, 'row-' + x)
    assert.equal(hit.tile, x % 2 ? '0,1' : '0,0')
  }
})
