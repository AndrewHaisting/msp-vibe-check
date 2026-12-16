import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, PlaneGeometry, PerspectiveCamera, Scene } from 'three'
import { cameraMotion } from './motion.js'

test('only small mobile turns reuse a reflection and the last draw restores the original mesh', t => {
  const mobile = { matches: true }
  globalThis.matchMedia = () => mobile
  t.after(() => { delete globalThis.matchMedia })
  const scene = new Scene()
  const camera = new PerspectiveCamera()
  const canvas = new EventTarget()
  const mesh = new Mesh()
  scene.add(mesh)
  const original = mesh.geometry
  const simple = new PlaneGeometry()
  original.userData.moving = { geometry: simple }
  const motion = cameraMotion(scene, camera, canvas)
  const frame = (now, night = false) => {
    camera.rotation.y += 0.01
    assert.ok(motion.update(now, night, true))
    return camera.userData.reuseReflection
  }
  motion.update(0, false, true)
  assert.equal(frame(16), false)
  assert.equal(mesh.geometry, simple)
  assert.equal(frame(32), true)
  // Reduced motion can leave animation callbacks between two real draws.
  assert.equal(motion.update(48, false, false), false)
  assert.equal(frame(64), false)
  assert.equal(frame(80), true)
  assert.equal(motion.update(220, false, false), true)
  assert.equal(mesh.geometry, original)
  assert.ok(camera.userData.refreshReflection)
  assert.equal(motion.update(240, false, false), false)

  frame(260)
  camera.position.x++
  assert.equal(frame(280), false)
  camera.fov++
  assert.equal(frame(300), false)
  camera.rotation.y += 0.4
  assert.equal(frame(320), false)
  assert.equal(frame(340, true), false)
  assert.equal(mesh.geometry, original)
  frame(360, true)
  canvas.dispatchEvent(new Event('webglcontextrestored'))
  assert.equal(frame(380, true), false)
  assert.equal(mesh.geometry, original)
  mobile.matches = false
  assert.equal(frame(400, true), false)
  assert.equal(frame(420, true), false)
  assert.equal(mesh.geometry, original)
})
