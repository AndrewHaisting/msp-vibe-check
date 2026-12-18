import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { planes } from '../scene/reflection.js'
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
