import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { path } from '../scene/parkway/walk.js'
import { constrain } from '../scene/navigation.js'
import { start, junction, edgeZ, inlandZ, walkY, eyeHeight, walkZ } from '../scene/parkway/profile.js'
import { createMotion } from './motion.js'

const opening = { position: new Vector3(start, walkY(start) + eyeHeight, walkZ(start)) }

function setup() {
  const camera = new PerspectiveCamera()
  const p = camera.position.copy(opening.position)
  const aim = {
    yaw: path.bearing(0),
    look(yaw, pitch) {
      this.yaw = yaw
      camera.rotation.set(pitch, -yaw, 0, 'YXZ')
    },

  }
  const notices = []
  const motion = createMotion(camera, { path, constrain }, aim, (walking, place) => {
    notices.push([walking, place])
  })
  motion.setWalk(true)
  return { motion, camera, p, aim, notices }
}

test('a complete walk returns to the same spot and reports both endpoints', () => {
  const { motion, p, aim, notices } = setup()
  const keys = new Set(['w', 'shift'])
  for (const sign of [1, -1]) {
    const before = p.clone()
    const steps = Math.ceil(path.length / 5.8 * 60)
    for (let i = 0; i <= steps; i++) {
      motion.move(keys, 1 / 60)
      assert.equal(p.z, walkZ(p.x))
      assert.equal(p.y, walkY(p.x) + eyeHeight)
      assert.ok(sign * (p.x - before.x) >= 0)
      const length = p.distanceTo(before)
      assert.ok(length <= 5.81 / 60)
      if (i + 1 < steps) assert.ok(length >= 5.79 / 60)
      before.copy(p)
    }
    assert.equal(p.x, sign > 0 ? junction : start)
    assert.ok(sign * Math.sin(aim.yaw) > 0.9)
    motion.turnAround()
  }
  assert.deepEqual(p.toArray(), opening.position.toArray())
  assert.deepEqual(notices.filter(([, loc]) => loc).map(([, loc]) => loc), [path.to, path.from])
})

test('a pan cannot reverse a held walk or change camera height', () => {
  const { motion, p, aim } = setup()
  const keys = new Set(['w'])
  for (let i = 0; i < 600; i++) {
    aim.look(1.39 - i * Math.PI / 600, -1.45)
    const x = p.x
    motion.move(keys, 1 / 60)
    assert.ok(p.x > x)
    assert.equal(p.y, walkY(p.x) + eyeHeight)
  }
  const last = p.clone()
  assert.equal(motion.move(new Set(), 1 / 60), false)
  assert.ok(last.equals(p))
  motion.move(keys, 1 / 60)
  assert.ok(p.x < last.x)
})

test('stick, slides and sidesteps stay clear of the rail and the seat in both directions', () => {
  const { motion, camera, p } = setup()
  camera.userData.input = { forward: 1, right: 1, sprint: true }
  const keys = new Set()
  for (let i = 0; i < 3200; i++) {
    motion.move(keys, 1 / 25)
    assert.ok(p.z >= edgeZ(p.x) + 0.469)
    assert.ok(p.z <= inlandZ(p.x) - 0.489)
    if (i === 1499) motion.turnAround()
  }
  assert.equal(p.x, start)
  motion.turnAround()
  motion.slide(16, -30)
  assert.ok(p.x > start + 150)
  assert.ok(Math.abs(p.z - edgeZ(p.x) - 0.47) < 1e-5)
})

test('walking against either edge eases around the corners of each overlook', () => {
  for (const sign of [-1, 1]) {
    for (const side of [-1, 1]) {
      const { p } = setup()
      const last = p.clone()
      let offset = 0
      for (let i = 0; i <= Math.floor(path.length * 30); i++) {
        const distance = sign > 0 ? i / 30 : path.length - i / 30
        offset = path.place(p, distance, offset + side / 30)
        assert.ok(!i || p.distanceTo(last) < 0.057)
        last.copy(p)
      }
    }
  }
})

test('take off and land on the nearest part of the walk, also from beyond its ends', () => {
  const { motion, p } = setup()
  motion.move(new Set([' ']), 0.05)
  assert.equal(motion.walking, false)
  assert.ok(p.y > 4.8)
  for (const x of [start - 5, 81, 143, 181.17, 378, junction + 8]) {
    p.set(x, 52, walkZ(x))
    motion.setWalk(true)
    assert.ok(Math.abs(p.x - Math.max(start, Math.min(junction, x))) < 0.001)
    assert.equal(p.z, walkZ(p.x))
    assert.equal(p.y, walkY(p.x) + eyeHeight)
    motion.setWalk(false)
  }
})
