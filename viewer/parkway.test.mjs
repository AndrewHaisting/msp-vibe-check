import test from 'node:test'
import assert from 'node:assert/strict'
import { constrain, camera, nearPlane } from '../scene/navigation.js'
import {
  start, junction, walkY, walkZ, edgeZ, inlandZ, trailWest, trailEast,
  roadHalf, roadZ, landY, eyeHeight,
} from '../scene/parkway/profile.js'

test('the entire river walk is under the lens and within flight limits', () => {
  const p = camera.position.clone()
  const previous = p.clone()
  let distance = 0
  const steps = Math.ceil((junction - start) / 0.05)
  for (let i = 0; i <= steps; ++i) {
    const x = start + (junction - start) * i / steps
    const z = walkZ(x)
    const y = walkY(x)
    p.set(x, y + eyeHeight, z)
    constrain(p, previous)
    assert.equal(p.x, x)
    assert.equal(p.z, z)
    assert.equal(p.y, y + eyeHeight)
    assert.equal(landY(x, z), y)
    assert.ok(z > edgeZ(x) + 1.2)
    assert.ok(z < inlandZ(x) - 1.3)
    assert.ok(trailWest(x) >= inlandZ(x))
    assert.ok(trailEast(x) <= roadZ(x) - roadHalf(x) - 1.5)
    assert.ok(nearPlane(p) < 0.1)
    assert.ok(Math.abs(previous.y - p.y) < 0.002)
    distance += previous.distanceTo(p)
    previous.copy(p)
  }
  assert.ok(distance > 471 && distance < 472)
})
