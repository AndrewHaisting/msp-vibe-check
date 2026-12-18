import test from 'node:test'
import assert from 'node:assert/strict'
import { Frustum, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { pools } from '../scene/river/pools.js'
import { planes, seesPool } from '../scene/reflection.js'
import { level, station, pointAt } from '../scene/river/course.js'

function reflectionAt(x, y, z) {
  return planes(x, y, z, new Vector3())
}

test('the pilot sees both surfaces on either side of each spillway', () => {
  for (const [x, z, head, tail] of [
    [478, -112, 0, -3.9],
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
    [383, 3.65, -68, Math.PI - 2.1],
    [600, 5, -154, 0.9],
    [9190, -16, -154, 1.84],
  ]) {
    assert.equal(facing(x, y, z, yaw), true)
    assert.equal(facing(x, y, z, yaw + Math.PI), false)
    assert.equal(facing(x, y, z, yaw), true)
  }
})
