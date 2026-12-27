import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, BoxGeometry, Mesh, MeshBasicMaterial, Scene, Vector3 } from 'three'
import { districtLayer } from '../scene/districts.js'
import { nearbyController } from '../scene/nearby.js'

const origin = new Vector3()
const away = new Vector3(600, 0, 0)
const view = { intersectsBox: () => true }

function fixture(load) {
  const parent = new Scene()
  const index = nearbyController(parent)
  const bounds = new Box3(new Vector3(-10, -10, -10), new Vector3(10, 10, 10))
  const layer = districtLayer(parent, index, {}, bounds, load)
  function visit(position) {
    const loading = layer.update(position)
    index(position, 1, view, true)
    return loading
  }
  return { parent, layer, visit }
}

test('district requests coalesce, late arrivals stay detached and revisits release geometry', async () => {
  let resolve, requests = 0, releases = 0, removals = 0
  const material = new MeshBasicMaterial()
  const { parent, layer, visit } = fixture(() => {
    requests++
    return new Promise(done => { resolve = done })
  })
  visit(away)
  assert.equal(requests, 0)
  assert.equal(visit(new Vector3(220, 0, 0)), true)
  assert.equal(visit(origin), true)
  const loaded = layer.prepare(origin)
  visit(away)
  resolve({ default({ detail }) {
    detail([-1, -1, -1], [1, 1, 1], 30, group => {
      const shape = new BoxGeometry()
      shape.addEventListener('dispose', () => releases++)
      group.add(new Mesh(shape, material))
    })
    return () => removals++
  } })
  await loaded
  assert.equal(parent.children.length, 0)
  for (let i = 1; i <= 3; i++) {
    visit(origin)
    assert.equal(parent.children[0].children.length, 1)
    visit(new Vector3(320, 0, 0))
    assert.ok(layer.mounted)
    assert.equal(releases, i)
    visit(away)
    assert.equal(parent.children.length, 0)
    assert.equal(removals, i)
  }
  assert.equal(requests, 1)
})

test('failed loads leave the base usable, fail captures and retry on reentry', async () => {
  const attempts = []
  const { layer, visit } = fixture(async attempt => {
    attempts.push(attempt)
    if (!attempt) throw Error('offline')
    return { default() {} }
  })
  await assert.rejects(layer.prepare(origin), /offline/)
  assert.equal(visit(origin), false)
  assert.equal(layer.mounted, false)
  visit(away)
  await layer.prepare(origin)
  visit(origin)
  assert.ok(layer.mounted)
  assert.deepEqual(attempts, [0, 1])
})
