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
