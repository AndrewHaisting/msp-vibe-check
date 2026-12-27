import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, BoxGeometry, Frustum, Group, Matrix4, PerspectiveCamera, Mesh, MeshBasicMaterial, Scene, Vector3 } from 'three'
import { nearby, nearbyController, sharedGeometry } from '../scene/nearby.js'

const view = { intersectsBox: () => true }
const bounds = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1))

test('nearby details follow static parents, survive reversals and release only owned geometry', () => {
  const scene = new Scene()
  const parent = new Group()
  parent.position.set(-260, 0, 70)
  scene.add(parent)
  const material = new MeshBasicMaterial()
  const base = new Mesh(new BoxGeometry(), material)
  parent.add(base)
  let built = 0, disposed = 0
  material.addEventListener('dispose', () => assert.fail('shared material released'))
  nearby(parent, bounds, 10, group => {
    built++
    const geometry = new BoxGeometry()
    geometry.addEventListener('dispose', () => disposed++)
    group.add(new Mesh(geometry, material), new Mesh(geometry, material))
  })
  const update = nearbyController(scene)
  const visit = (x, scale = 1) => update(new Vector3(x, 0, 70), scale, view)
  visit(1000)
  assert.equal(built, 0)
  visit(-250)
  const detail = parent.children[1]
  assert.equal(detail.children[0].matrixWorld.elements[12], -260)
  visit(-248)
  assert.equal(detail.visible, false)
  visit(-250)
  assert.equal(detail.visible, true)
  assert.equal(built, 1)
  visit(1000)
  assert.equal(disposed, 1)
  assert.deepEqual(parent.children, [base])
  visit(-235, 3)
  assert.equal(built, 2)
})

test('a dense block builds nearest first and keeps a bounded number of models', () => {
  const scene = new Scene()
  for (let i = 99; i >= 0; i--) {
    const box = bounds.clone().translate(new Vector3(i * 3, 0, 0))
    nearby(scene, box, 320, group => { group.name = String(i) })
  }
  const update = nearbyController(scene)
  const eye = new Vector3()
  assert.equal(update(eye, 1, view), true)
  assert.deepEqual(scene.children.map(group => group.name), ['0', '1'])
  for (let i = 0; i < 30; i++) update(eye, 1, view)
  assert.equal(scene.children.length, 32)
  eye.x = 297
  assert.equal(update(eye, 1, view), true)
  assert.deepEqual(scene.children.map(group => group.name), ['99', '98'])
  assert.equal(update(eye, 1, view, true), false)
  assert.equal(scene.children.length, 32)
  update(eye, 0)
  assert.equal(scene.children.length, 0)
})

test('adding distant districts does not build or visit their models on a local frame', () => {
  class RemoteBounds extends Box3 {
    distanceToPoint() {
      assert.fail('remote model queried')
    }
  }
  const scene = new Scene()
  for (let i = 0; i < 1000; i++) {
    const remote = new RemoteBounds().copy(bounds).translate(new Vector3(5000 + i * 32, 0, 0))
    nearby(scene, remote, 45, () => assert.fail('remote model built'))
  }
  nearby(scene, bounds, 45, group => { group.name = 'local' })
  const update = nearbyController(scene)
  update(new Vector3(), 1, view)
  assert.deepEqual(scene.children.map(group => group.name), ['local'])
})

test('a visible detail gets the first build and replaces offscreen models at capacity', () => {
  const scene = new Scene()
  const camera = new PerspectiveCamera(60, 1, .1, 100)
  const frustum = new Frustum()
  for (const z of [-40, ...Array.from({ length: 32 }, (_, i) => i + 2)]) {
    nearby(scene, bounds.clone().translate(new Vector3(0, 0, z)), 50, group => { group.name = String(z) })
  }
  const update = nearbyController(scene)
  function face(yaw, settle = false) {
    camera.rotation.y = yaw
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    update(camera.position, 1, frustum, settle)
  }
  face(0)
  assert.equal(scene.children[0].name, '-40')
  face(Math.PI, true)
  assert.equal(scene.children.length, 32)
  assert.equal(scene.getObjectByName('-40'), undefined)
  face(0)
  assert.equal(scene.children.length, 32)
  assert.ok(scene.getObjectByName('-40'))
})

test('small movements at the last slot do not rebuild equally close clusters', () => {
  const scene = new Scene()
  let builds = 0
  for (const x of [...Array(31).fill(0), -20, 20]) {
    nearby(scene, bounds.clone().translate(new Vector3(x, 0, 0)), 50, group => {
      builds++
      group.name = String(x)
    })
  }
  const update = nearbyController(scene)
  for (const x of [-.1, .1, -.1, .1]) update(new Vector3(x, 0, 0), 1, view, true)
  assert.equal(builds, 32)
  assert.ok(scene.getObjectByName('-20'))
  update(new Vector3(5, 0, 0), 1, view)
  assert.equal(builds, 33)
  assert.ok(scene.getObjectByName('20'))
})

test('a world-owned shape survives departure and reuse by a second cluster', () => {
  const scene = new Scene()
  const shape = sharedGeometry(new BoxGeometry())
  const material = new MeshBasicMaterial()
  let disposed = 0
  shape.addEventListener('dispose', () => disposed++)
  for (const x of [0, 50]) {
    nearby(scene, bounds.clone().translate(new Vector3(x, 0, 0)), 10, group => {
      group.add(new Mesh(shape, material))
    })
  }
  const update = nearbyController(scene)
  for (const x of [0, 50, 100]) update(new Vector3(x, 0, 0), 1, view)
  assert.equal(disposed, 0)
  shape.dispose()
  assert.equal(disposed, 1)
})
