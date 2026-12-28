import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { riverSun, solarView } from '../scene/environment/sun.js'

const direction = new Vector3(-0.44534, 0.43101, 0.78475).normalize()

test('both banks and their bridge decks see the same static sun', () => {
  const view = solarView(direction)
  for (const p of [
    [-1053.9, 4.18, -6],
    [-1007.3, 7.83, 378.4],
    [175, 4.6, -211],
    [472.2, 5.27, -436.2],
    [802.6, 1.29, 1.9],
    [1955.3, 14, -1141.3],
    [2040, -10, -792],
  ]) {
    const light = new Vector3(...p).project(view)
    assert.ok(Math.max(...light.toArray().map(Math.abs)) < 0.92)
    const q = new Vector3(...p).addScaledVector(direction, 80).project(view)
    assert.ok(Math.hypot(q.x - light.x, q.y - light.y) < 0.000001)
    assert.ok(q.z < light.z)
  }
})

test('the one-time depth pass keeps full instance rows when working detail changes and rebuilds on restore', () => {
  const canvas = new EventTarget()
  const original = {}
  let target = original
  let count = 0
  const renderer = {
    domElement: canvas,
    capabilities: { maxTextureSize: 4096 },
    getRenderTarget() {
      return target
    },
    setRenderTarget(t) {
      target = t
    },
    shadowMap: { needsUpdate: true },
    render(world) {
      count++
      assert.equal(this.shadowMap.needsUpdate, false)
      assert.equal(world.children.length, 1)
      const [caster] = world.children
      assert.equal(caster.count, 5)
      assert.equal(caster.instanceMatrix, parts.instanceMatrix)
      assert.equal(caster.matrix.elements[12], 31)
      assert.equal(target.width, 4096)
      if (count === 1) throw new Error('lost')
    },
  }
  const root = new Group()
  root.position.x = 30
  const g = new BoxGeometry()
  const m = new MeshBasicMaterial()
  const parts = new InstancedMesh(g, m, 5)
  parts.position.x = 1
  const train = new Mesh(g, m)
  parts.userData.sunCaster = train.userData.sunCaster = train.userData.moving = true
  root.add(parts, train, new Mesh(g, m))
  const lighting = riverSun(renderer, direction)
  lighting.gather(root)
  parts.count = 2
  assert.throws(lighting.bake, /lost/)
  assert.equal(target, original)
  assert.ok(renderer.shadowMap.needsUpdate)
  lighting.bake()
  lighting.bake()
  assert.equal(count, 2)
  canvas.dispatchEvent(new Event('webglcontextrestored'))
  lighting.bake()
  assert.equal(count, 3)
  assert.equal(target, original)
  assert.ok(renderer.shadowMap.needsUpdate)
})

test('tiles extend the directional depth buffer once per page and repopulate it after edits and context restoration', () => {
  const canvas = new EventTarget(), original = {}, shadow = { camera: {}, map: {} }
  const rows = []
  let target = original
  const renderer = {
    domElement: canvas, autoClear: true, capabilities: { maxTextureSize: 4096 },
    getRenderTarget: () => target,
    setRenderTarget(t) { target = t },
    shadowMap: { needsUpdate: true },
    render(world, camera) {
      assert.equal(target, shadow.map)
      assert.equal(camera, shadow.camera)
      assert.equal(this.autoClear, false)
      assert.equal(this.shadowMap.needsUpdate, false)
      assert.ok(world.children.every(mesh => !mesh.instanceColor))
      rows.push(world.children.map(mesh => mesh.userData.source.page.url))
    },
  }
  const lighting = riverSun(renderer, direction, shadow)
  const group = new Group()
  const active = new Map([['5,6', { pieces: [{ block: { mounted: true, group } }] }]])
  const add = url => {
    const part = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 1)
    part.userData.source = { site: 'pier', page: { cast: 'directional', url } }
    part.instanceColor = {}
    group.add(part)
    return part
  }
  const first = add('column')
  lighting.expose(active)
  assert.deepEqual(rows, [])
  assert.ok(lighting.pending)
  renderer.shadowMap.needsUpdate = false
  lighting.expose(active)
  assert.ok(!lighting.pending)
  lighting.expose(active)
  add('arch')
  lighting.expose(active)
  first.removeFromParent()
  add('column')
  lighting.expose(active)
  assert.deepEqual(rows, [['column'], ['arch']])
  for (const reset of [lighting.reset, () => canvas.dispatchEvent(new Event('webglcontextrestored'))]) {
    reset()
    assert.ok(renderer.shadowMap.needsUpdate)
    renderer.shadowMap.needsUpdate = false
    lighting.expose(active)
    assert.deepEqual(rows.at(-1), ['arch', 'column'])
  }
  assert.equal(rows.length, 4)
  assert.ok(group.children.every(mesh => mesh.instanceColor))
  assert.equal(target, original)
  assert.equal(renderer.autoClear, true)
})

test('the merged skyline casts only its leading solid ranges once and restores the full draw even after a failed pass', () => {
  const canvas = new EventTarget(), original = {}
  const ranges = []
  let target = original, fail = true
  const renderer = {
    domElement: canvas, autoClear: true, capabilities: { maxTextureSize: 4096 },
    getRenderTarget: () => target,
    setRenderTarget(t) { target = t },
    shadowMap: { needsUpdate: true },
    render(world) {
      if (!world.children.length) return
      const [caster] = world.children
      assert.ok(caster.visible)
      assert.ok(!this.autoClear)
      ranges.push({ ...caster.geometry.drawRange })
      if (fail) throw Error('lost')
    },
  }
  const light = riverSun(renderer, direction)
  const page = { url: 'district', shadows: 7 }
  const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial())
  mesh.visible = false
  mesh.geometry.setDrawRange(6, 30)
  assert.throws(() => light.horizon(page, mesh), /lost/)
  assert.deepEqual(mesh.geometry.drawRange, { start: 6, count: 30 })
  assert.equal(target, original)
  assert.ok(!mesh.visible)
  fail = false
  light.horizon(page, mesh)
  light.horizon(page, mesh)
  light.horizon(page, new Mesh(mesh.geometry))
  assert.equal(ranges.length, 2)
  light.reset()
  light.horizon(page, mesh)
  assert.deepEqual(ranges, Array(3).fill({ start: 0, count: 21 }))
  assert.deepEqual(mesh.geometry.drawRange, { start: 6, count: 30 })
  assert.ok(renderer.autoClear && renderer.shadowMap.needsUpdate)
  assert.ok(!mesh.visible)
})
