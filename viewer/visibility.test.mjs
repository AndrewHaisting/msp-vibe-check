import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BoxGeometry,
  BufferGeometry,
  Mesh,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
} from 'three'
import { fittings } from '../scene/quality.js'

function hardware(lit, gain = 1.5) {
  const pieces = 24
  const g = new BoxGeometry()
  const row = new InstancedBufferAttribute(new Float32Array(pieces * 4), 4)
  const mesh = new InstancedMesh(g, new MeshBasicMaterial(), pieces)
  g.setAttribute('finish', row)
  for (let i = 0; i < pieces; i++) {
    const size = 0.01 + 0.007 * (i % 9)
    mesh.setMatrixAt(i, new Matrix4().makeScale(size, size, 0.16).setPosition(i, 0.5, 0))
    row.setXYZW(i, lit === i ? gain : 0, i, i * 2, i + 1)
    mesh.setColorAt(i, new Color(i, 0, i + 1))
  }
  const scene = new Scene()
  scene.add(mesh)
  const camera = new PerspectiveCamera(45, 1, 0.05, 1700)
  const renderer = { domElement: { height: 720 }, shadowMap: { needsUpdate: false } }
  const focus = fittings(scene, renderer)
  return {
    mesh,
    camera,
    scene,
    row,
    place(distance, shadow = false) {
      renderer.shadowMap.needsUpdate = shadow
      camera.position.set(12, 1, distance)
      focus(camera)
      return mesh.count
    },
  }
}
test('projected size keeps a beacon visible and sorts its whole row together', () => {
  const { mesh, place, row } = hardware(14)
  assert.equal(place(1200), 1)
  assert.equal(row.getX(0), 1.5)
  assert.equal(hardware(14, 1).place(1200), 0)
  assert.equal(row.getY(0), 14)
  const id = new Matrix4(),
    tint = new Color()
  assert.equal(place(1), 24)
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, id)
    mesh.getColorAt(i, tint)
    const j = id.elements[12]
    assert.equal(tint.r, j)
    assert.equal(tint.b, j + 1)
    assert.equal(row.getY(i), j)
    assert.equal(row.getZ(i), j * 2)
  }
})
test('turning back restores the same bolt count and the static shadow always gets the entire batch', () => {
  const { place, mesh } = hardware()
  const count = place(143)
  assert.ok(count > 0 && count < 24)
  assert.equal(place(1350), 0)
  assert.equal(mesh.layers.mask, 0)
  assert.equal(place(1350, true), 24)
  assert.equal(mesh.layers.mask, 1)
  assert.equal(place(143), count)
  assert.equal(place(1), 24)
})

test('a deck hidden from the eye can still be visible to a reflection', () => {
  const { mesh, scene, camera, place } = hardware(14)
  camera.rotation.y = Math.PI
  place(9)
  assert.equal(mesh.layers.mask, 0)
  const mirror = camera.clone()
  mirror.rotation.set(0, 0, 0)
  mirror.updateMatrixWorld()
  scene.userData.trim(mirror)
  assert.equal(mesh.layers.mask, 1)
  scene.userData.trim(camera)
  assert.equal(mesh.layers.mask, 0)
  place(9, true)
  assert.equal(mesh.layers.mask, 1)
})

test('fixed bridges keep their world transforms while a moving train advances within its parent', () => {
  const scene = new Scene()
  const bridge = new Group(), train = new Group(), coach = new Group()
  bridge.position.set(100, 7, 11)
  train.position.x = -3
  train.userData.moving = true
  coach.position.z = 4
  train.add(coach)
  bridge.add(train)
  scene.add(bridge)
  const prepare = fittings(scene, { domElement: { height: 720 }, shadowMap: {} })
  assert.equal(scene.matrixWorldAutoUpdate, false)
  assert.deepEqual(coach.matrixWorld.elements.slice(12, 15), [97, 7, 15])
  bridge.updateMatrixWorld = () => assert.fail('the fixed scene was traversed')
  train.position.x += 13
  prepare(new PerspectiveCamera())
  assert.deepEqual(coach.matrixWorld.elements.slice(12, 15), [110, 7, 15])
})

test('reflection reach masks distant geometry only during the mirror pass', () => {
  const { mesh, place, scene, camera } = hardware(2)
  place(260)
  const mask = mesh.layers.mask
  assert.ok(mask)
  scene.userData.trim(camera, 190)
  assert.equal(mesh.layers.mask, 0)
  scene.userData.trim(camera)
  assert.equal(mesh.layers.mask, mask)
})

test('a second index over the same profile reuses its bounds while an independent proxy keeps its own', () => {
  const scene = new Scene()
  const full = new BoxGeometry(10, 4, 2)
  const proxy = new BufferGeometry()
  proxy.setAttribute('position', full.getAttribute('position'))
  proxy.setIndex([0, 1, 2])
  Object.assign(full.userData, { proxy, focus: .1 })
  const unrelated = new BoxGeometry(1, 1, 1)
  const different = new BoxGeometry(2, 2, 2)
  unrelated.computeBoundingSphere()
  const expected = unrelated.boundingSphere.clone()
  Object.assign(different.userData, { proxy: unrelated, focus: .1 })
  const one = new Mesh(full)
  scene.add(one, new Mesh(different))
  const focus = fittings(scene, { domElement: { height: 720 }, shadowMap: {} })
  const eye = new PerspectiveCamera(60, 1, .1, 1e4)
  eye.position.z = 500
  focus(eye)
  assert.equal(one.geometry, proxy)
  assert.ok(proxy.boundingSphere)
  assert.equal(proxy.boundingSphere, full.boundingSphere)
  assert.equal(proxy.boundingBox, full.boundingBox)
  assert.deepEqual(unrelated.boundingSphere, expected)
  eye.position.z = 1
  focus(eye)
  assert.equal(one.geometry, full)
})
