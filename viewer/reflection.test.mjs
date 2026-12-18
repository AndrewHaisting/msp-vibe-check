import test from 'node:test'
import assert from 'node:assert/strict'
import { Frustum, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { pools } from '../scene/river/pools.js'
import { planes, reflection, seesPool } from '../scene/reflection.js'
import { level, station, pointAt } from '../scene/river/course.js'

function reflectionAt(x, y, z) {
  return planes(x, y, z, new Vector3())
}

test('an independent mirror pass restores the eye mask, water and target before drawing the main view', () => {
  const eye = new PerspectiveCamera(50, 1, 0.64, 1700)
  eye.position.set(13.2, 1.85, 141)
  eye.updateMatrixWorld()
  const water = { visible: true }
  const screen = {}
  let active = screen, mask = eye, calls = 0
  const scene = { userData: { trim: c => { mask = c } } }
  const renderer = {
    domElement: new EventTarget(),
    extensions: { has: () => true },
    getContext: () => ({ getInternalformatParameter: () => [] }),
    getDrawingBufferSize: size => size.set(1260, 720),
    getRenderTarget: () => active,
    setRenderTarget(target) { active = target },
    render(root, mirror) {
      calls++
      assert.equal(root, scene)
      assert.notEqual(mirror, eye)
      assert.equal(mirror, mask)
      assert.equal(water.visible, false)
      assert.notEqual(active, screen)
    },
  }
  const night = { value: 0 }
  const { paint } = reflection(renderer, { value: 1 }, night)
  paint(scene, eye, water)
  assert.equal(mask, eye)
  assert.equal(water.visible, true)
  assert.equal(active, screen)
  paint(scene, eye, water)
  assert.equal(calls, 1)
  night.value = 1
  paint(scene, eye, water)
  assert.equal(calls, 2)
})

test('the pilot sees both surfaces on either side of each spillway', () => {
  for (const [x, z, head, tail] of [
    [411, -83, 0, -3.9],
    [611, -154, -3.9, -15.93],
    [1300, -667, -15.93, -21.03],
    [9263, -126, -22.03, -30.53],
  ]) {
    const s = station(x, z)
    for (const d of [-8, 28]) {
      const p = pointAt(s + d)
      const [first, second, weight] = reflectionAt(p.x, head + 4, p.z).toArray()
      assert.deepEqual(
        [first, second].sort((a, b) => b - a),
        [head, tail],
      )
      assert.equal(weight, 1)
    }
    const p = pointAt(s + 48)
    const { x: surface, z: weight } = reflectionAt(p.x, tail + 1.8, p.z)
    assert.equal(surface, tail)
    assert.equal(weight, 0)
  }
})

test('a single local mirror follows the grade away from the drops', () => {
  for (const [x, z] of [
    [-4400, -1300],
    [13, 141],
    [2290, -910],
    [8370, -630],
    [9480, -101],
  ]) {
    const h = level(x, z)
    assert.deepEqual(reflectionAt(x, h + 2, z).toArray(), [h, 0, 0])
  }
})

test('looking away from the drop saves a pass and turning back restores it', () => {
  const { patches } = pools().userData
  const camera = new PerspectiveCamera(53.4, 0.5, 0.64, 1700)
  const frustum = new Frustum()
  function facing(x, y, z, yaw) {
    camera.position.set(x, y, z)
    camera.rotation.y = -yaw
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const levels = reflectionAt(x, y, z)
    assert.ok(levels.z > 0)
    return seesPool(patches, levels, frustum)
  }
  for (const [x, y, z, yaw] of [
    [289, 3.65, -10, Math.PI - 2.1],
    [600, 5, -154, 0.9],
    [9190, -16, -154, 1.84],
  ]) {
    assert.equal(facing(x, y, z, yaw), true)
    assert.equal(facing(x, y, z, yaw + Math.PI), false)
    assert.equal(facing(x, y, z, yaw), true)
  }
})
