import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, BoxGeometry, Mesh, MeshBasicMaterial, Scene, Vector3 } from 'three'
import { districtController, districtLayer } from '../scene/districts.js'
import { nearbyController } from '../scene/nearby.js'

const origin = new Vector3()
const away = new Vector3(600, 0, 0)
const view = { intersectsBox: () => true }

function fixture(load, tools = {}, standin) {
  const parent = new Scene()
  const index = nearbyController(parent)
  const bounds = new Box3(new Vector3(-10, -10, -10), new Vector3(10, 10, 10))
  const layer = districtLayer(parent, index, tools, bounds, load, standin)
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

test('a request that fails after departure retries on the first frame back', async () => {
  const attempts = []
  let reject
  const { layer, visit } = fixture(attempt => {
    attempts.push(attempt)
    if (!attempt) return new Promise((_, fail) => { reject = fail })
    return Promise.resolve({ default() {} })
  })
  visit(origin)
  const pending = layer.prepare(origin)
  visit(away)
  reject(Error('late failure'))
  await assert.rejects(pending, /late failure/)
  assert.equal(visit(origin), true)
  assert.deepEqual(attempts, [0, 1])
  await layer.prepare(origin)
  visit(origin)
  assert.ok(layer.mounted)
})

test('overlapping districts request together and leave independently', async () => {
  const parent = new Scene()
  const requests = []
  function district(x) {
    return {
      bounds: new Box3(new Vector3(x, 0, 0), new Vector3(x, 10, 10)),
      load: async () => {
        requests.push(x)
        return { default() {} }
      },
    }
  }
  const layers = districtController(parent, nearbyController(parent), {}, {
    west: district(0), east: district(220), distant: district(1200),
  })
  assert.ok(layers.update(origin))
  assert.deepEqual(requests, [0, 220])
  await layers.prepare(origin)
  layers.update(origin, true)
  assert.deepEqual(layers.mounted, { west: true, east: true, distant: false })
  layers.update(away)
  assert.deepEqual(layers.mounted, { west: false, east: true, distant: false })
  assert.equal(parent.children.length, 1)
})

test('broken builders leave the base interactive and fail captures until reentry', async () => {
  let mounts = 0
  const { layer, visit, parent } = fixture(async () => ({
    default() {
      if (++mounts === 1) throw Error('broken builder')
    },
  }))
  await layer.prepare(origin)
  assert.throws(() => layer.update(origin, true), /broken builder/)
  assert.equal(visit(origin), false)
  assert.equal(parent.children.length, 0)
  await assert.rejects(layer.prepare(origin), /broken builder/)
  assert.equal(mounts, 1)
  visit(away)
  await layer.prepare(origin)
  visit(origin)
  assert.ok(layer.mounted)
})

test('two dense districts share the frame limit and resident budget', async () => {
  const parent = new Scene()
  const index = nearbyController(parent)
  const district = {
    bounds: new Box3(origin, origin),
    load: async () => ({
      default({ detail }) {
        for (let i = 0; i < 24; i++) detail([i, 0, 0], [i + 1, 1, 1], 40, () => {})
      },
    }),
  }
  const layers = districtController(parent, index, {}, { east: district, west: district })
  await layers.prepare(origin)
  layers.update(origin)
  assert.ok(index(origin, 1, view))
  assert.deepEqual(parent.children.map(root => root.children.length), [1, 1])
  index(origin, 1, view, true)
  assert.deepEqual(parent.children.map(root => root.children.length), [16, 16])
  layers.update(away)
  assert.equal(parent.children.length, 0)
})

test('interactive mount failure rolls back the root and runs district cleanup', async () => {
  const parent = new Scene()
  const index = { mount() { throw Error('index failed') } }
  let disposed = 0
  const layer = districtLayer(parent, index, {}, new Box3(origin, origin), async () => ({
    default: () => () => disposed++,
  }))
  await layer.prepare(origin)
  assert.equal(layer.update(origin), false)
  assert.equal(layer.mounted, false)
  assert.equal(parent.children.length, 0)
  assert.equal(disposed, 1)
  assert.throws(() => layer.update(origin, true), /index failed/)
})

test('stages build one per frame and rehearse each material before the standin gives way', async () => {
  const log = [], standin = { visible: true }
  let warmed
  const tools = { warm: () => new Promise(done => { warmed = done }) }
  const { parent, layer, visit } = fixture(async () => ({ default({ root, stage }) {
    for (const name of ['walls', 'roof']) stage(() => { log.push(name); root.add(new Mesh()) })
    return () => log.push('disposed')
  } }), tools, standin)
  await layer.prepare(origin)
  assert.equal(visit(origin), true)
  assert.deepEqual(log, ['walls'])
  assert.equal(visit(origin), true)
  assert.deepEqual(log, ['walls', 'roof'])
  assert.equal(visit(origin), true)
  assert.deepEqual([parent.children.length, standin.visible], [0, true])
  warmed()
  await Promise.resolve()
  await Promise.resolve()
  for (const name of ['walls', 'roof']) {
    visit(origin)
    const shown = parent.children[0].children.map(mesh => mesh.visible)
    assert.deepEqual([shown, standin.visible, layer.mounted], [[name === 'walls', name === 'roof'], true, false])
  }
  visit(origin)
  assert.ok(parent.children[0].children.every(mesh => mesh.visible && mesh.frustumCulled))
  assert.deepEqual([parent.children.length, standin.visible, layer.mounted], [1, false, true])
  visit(away)
  assert.deepEqual([parent.children.length, standin.visible], [0, true])
  assert.equal(log.at(-1), 'disposed')
})

test('a stage repeats while it reports more work and later stages wait for its promise', async () => {
  const log = []
  let resolve
  const { layer, visit } = fixture(async () => ({ default({ root, stage }) {
    let rounds = 0
    stage(() => { log.push('slice'); return ++rounds < 3 })
    stage(() => new Promise(done => { resolve = done }))
    stage(() => { log.push('last'); root.add(new Mesh()) })
  } }))
  await layer.prepare(origin)
  for (let i = 0; i < 6; i++) visit(origin)
  assert.deepEqual(log, ['slice', 'slice', 'slice'])
  resolve()
  await Promise.resolve()
  await Promise.resolve()
  visit(origin)
  assert.equal(log.at(-1), 'last')
  assert.ok(layer.mounted)
})

test('leaving mid-build abandons the work and a settled update finishes every stage', async () => {
  const log = []
  const { parent, layer, visit } = fixture(async () => ({ default({ root, stage }) {
    for (let i = 0; i < 3; i++) stage(() => { log.push(i); root.add(new Mesh()) })
    return () => log.push('disposed')
  } }))
  await layer.prepare(origin)
  visit(origin)
  visit(away)
  assert.deepEqual(log, [0, 'disposed'])
  assert.equal(parent.children.length, 0)
  await layer.prepare(origin)
  layer.update(origin, true)
  assert.deepEqual(log, [0, 'disposed', 0, 1, 2])
  assert.ok(layer.mounted)
})
