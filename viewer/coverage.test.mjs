import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, MeshBasicMaterial, Scene, Vector3 } from 'three'
import { anchors, tileIndex } from '../scene/engine/space.js'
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

test('a held skyline follows the approach and release bands without flashing on a reversal', () => {
  const scene = new Scene()
  const site = { ...lot, hold: 2 }
  const tiles = [{ key: '2,-10', roofs: [[site.id, -30, 25, -10, 5, 28, 'roof']] }]
  silhouettes(scene, { instances() {} }, new MeshBasicMaterial(), {
    sites: [site], tiles, add() {},
  }, new Map())
  const { distance } = scene.userData.standins.warehouse.userData
  const amount = x => distance(new Vector3(345 + x, lot.floor, -1180), 1)
  assert.equal(amount(540), 0)
  const halfway = amount(482.5)
  assert.ok(Math.abs(halfway - .5) < .01)
  assert.equal(amount(487), halfway)
  assert.equal(amount(480), amount(481))
  assert.equal(amount(450), 1)
  assert.equal(amount(540), 1)
  const samples = Array.from({ length: 741 }, (_, i) => amount(540 + i * .1))
  assert.equal(samples.at(-1), 0)
  assert.ok(samples.every((v, i) => !i || v <= samples[i - 1] && samples[i - 1] - v < .004))
  assert.equal(amount(540), 0)
})

test('a basement only lowers the paving grid cells touching its opening', () => {
  const site = {
    ...lot, frame: new Matrix4(), coverage: [0, 0, 8, 8],
    pavingGrid: [5, 5, Buffer.alloc(25).toString('base64')], openings: [[1, 1, 2.5, 2.5]],
  }
  const mesh = apron(site, new MeshBasicMaterial())
  mesh.userData.lower({ bounds: site.coverage, at: (u, v) => site.floor + u + v }, 8)
  const points = mesh.geometry.attributes.position
  for (let k = 0; k < points.count; k++) {
    const x = points.getX(k), z = points.getZ(k)
    const expected = x <= 4 && z <= 4 ? 8 : site.floor + (x + z) / 8
    assert.ok(Math.abs(points.getY(k) + 1.2 - expected) < 1e-5)
  }
})

test('a distant roof in a mixed tile cannot declare another building ready', () => {
  const sites = ['court', 'mill'].map(id => ({ id, origin: [2, 8], floor: 4 }))
  const tiles = [
    { key: '-1,0', layers: ['court'], clip: [-128, 0, 0, 128], url: 'a', bounds: [-20, 0, 0, 12, 12, 12] },
    { key: '0,0', layers: ['court', 'mill'], detail: ['court'], clip: [0, 0, 128, 128], url: 'b', bounds: [0, 0, 0, 64, 64, 64] },
    { key: '1,0', layers: ['mill'], clip: [128, 0, 256, 128], url: 'c', bounds: [102, 0, 0, 210, 10, 10] },
  ]
  tileIndex(tiles)
  for (const order of [tiles, tiles.toReversed()]) {
    const homes = anchors(sites, order)
    assert.equal(homes.get('court').key, '0,0')
    assert.equal(homes.get('mill').key, '1,0')
    assert.equal(homes.get('mill').streamed, true)
  }
  assert.equal(anchors(sites, tiles.slice(0, 2)).get('mill').streamed, false)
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
