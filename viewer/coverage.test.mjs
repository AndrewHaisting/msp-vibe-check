import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, MeshBasicMaterial, Scene, Vector3 } from 'three'
import { mason, ASPHALT, CONCRETE } from '../scene/library/mason.js'
import { sampleGround } from '../scene/engine/paving.mjs'
import { apron, parcels, silhouettes } from '../scene/engine/coverage.js'

const lot = {
  id: 'warehouse', heading: Math.PI / 2, origin: [300, -1180], floor: 12,
  coverage: [-30, -10, 25, 5], surround: [-75, -65, 125, 100],
}

test('mapped buildings yield to the core and stay available for a missing surround', () => {
  const corner = { id: 'plaza', coverage: [-3, -3, 3, 3], origin: [285, -1060], heading: 0, floor: 13 }
  const find = parcels([lot, corner])
  assert.deepEqual(find(298, -1204), { id: lot.id, replaced: true })
  assert.deepEqual(find(298, -1206), { id: lot.id, replaced: false })
  assert.equal(find(298, -1420), undefined)
  assert.deepEqual(find(285, -1060), { id: corner.id, replaced: true })
})

test('the instanced stand-in and its shadow have the original roof line and bearing', () => {
  const scene = new Scene()
  const casts = []
  const shadows = { instances(mesh) { casts.push(mesh) } }
  const reports = []
  const tiles = [{ key: '2,-10', roofs: [[lot.id, -30, 25, -10, 5, 28.4, 'roof']] }]
  silhouettes(scene, shadows, new MeshBasicMaterial(), {
    sites: [lot], tiles, add: (...args) => reports.push(args),
  }, new Map())
  assert.equal(reports.length, 1)
  assert.equal(reports[0][0], '2,-10')
  assert.equal(reports[0][2].triangles, 12)
  scene.updateMatrixWorld()
  const group = scene.userData.standins.warehouse
  const mass = group.children[0]
  assert.equal(mass, casts[0])
  const { replace, distance } = group.userData
  const eye = new Vector3(840, 28.4, -1150)
  const amount = distance(eye, 1)
  assert.ok(amount > .4 && amount < .6)
  replace(amount)
  assert.ok(group.visible)
  assert.equal(mass.userData.opacity, 1 - amount)
  replace(distance(eye, 2))
  assert.ok(!group.visible)
  eye.x += 100
  replace(distance(eye, 1))
  assert.ok(group.visible)
  assert.equal(mass.userData.opacity, 1)
  mass.computeBoundingBox()
  const bounds = mass.boundingBox.clone().applyMatrix4(mass.matrixWorld)
  assert.ok(bounds.max.distanceTo(new Vector3(305, 28.4, -1150)) < .0001)
  assert.ok(Math.abs(bounds.min.x - 290) < .0001)
  assert.ok(Math.abs(bounds.min.z + 1205) < .0001)
})

test('a surveyed slope survives the offline grid and vertical walls do not become paving', () => {
  const site = {
    ...lot, coverage: [0, 0, 26, 33],
    frame: new Matrix4().makeRotationY(lot.heading).setPosition(lot.origin[0], 0, lot.origin[1]),
  }
  const make = mason()
  make.face(ASPHALT, [[0, 12.13, 33], [26, 13.37, 33], [26, 13.37, 0], [0, 12.13, 0]], 0xaf9270)
  make.face(CONCRETE, [[0, 12, 0], [26, 12, 0], [26, 14, 0], [0, 14, 0]], 0x999999)
  const pavingGrid = sampleGround([make.finish()], site)
  const mesh = apron({ ...site, pavingGrid }, new MeshBasicMaterial())
  const { position, paint, front } = mesh.geometry.attributes
  const local = site.frame.clone().invert()
  for (let i = 0; i < position.count; i++) {
    const p = new Vector3().fromBufferAttribute(position, i).applyMatrix4(local)
    assert.ok(Math.abs(p.y - .045 - (12.13 + p.x / 26 * 1.24)) < .101)
    assert.equal(front.getX(i), -3)
    assert.ok(paint.getX(i) > 0)
  }
  assert.equal(sampleGround([], site), undefined)
  assert.equal(sampleGround([make.finish()], { ...site, coverage: undefined }), undefined)
})
