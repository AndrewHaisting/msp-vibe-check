import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial, Scene, Vector3 } from 'three'
import { nearby, nearbyController } from '../scene/nearby.js'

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
  const visit = (x, scale = 1) => update(new Vector3(x, 0, 70), scale)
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
  assert.equal(update(eye, 1), true)
  assert.deepEqual(scene.children.map(group => group.name), ['0', '1'])
  for (let i = 0; i < 30; i++) update(eye, 1)
  assert.equal(scene.children.length, 32)
  eye.x = 297
  assert.equal(update(eye, 1), true)
  assert.deepEqual(scene.children.map(group => group.name), ['99', '98'])
  assert.equal(update(eye, 1, true), false)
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
  update(new Vector3(), 1)
  assert.deepEqual(scene.children.map(group => group.name), ['local'])
})
