import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BoxGeometry, Matrix4, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { assemble } from '../scene/engine/mesh.js'
import { cell } from '../scene/engine/manifest.js'
import { advanceReveal, revealFrames } from '../scene/engine/reveal.js'
import { districtGround } from '../scene/engine/grade.js'
import { walkways } from '../scene/geography/floors.js'

test('an arrival cannot skip a frame or keep a stationary camera awake after the last step', () => {
  const series = {}
  let previous = 0
  for (let i = 1; i <= revealFrames; i++) {
    assert.equal(advanceReveal(series, false), i < revealFrames)
    assert.ok(series.opacity > previous)
    assert.ok(series.opacity - previous <= .13)
    assert.ok(Math.abs(Math.round((1 - series.opacity) * 255) / 255 + series.opacity - 1) < 1e-8)
    previous = series.opacity
  }
  assert.equal(series.opacity, 1)
  assert.equal(advanceReveal(series, false), false)
  const shot = {}
  assert.equal(advanceReveal(shot, true), false)
  assert.equal(shot.opacity, 1)
})

test('an arriving model partitions its screen samples with its shell and retains the pose for picking', () => {
  const items = cell([0, 0, -2, 1, 1, 0, 19, 0, 0, 0, -30, 1, 1, 0, 7, 0], [{}], 'lamp')
  items.first = 71001
  const mesh = new BoxGeometry(), material = new MeshBasicMaterial()
  const body = assemble({ size: 1, error: .1 }, mesh, material, items)
  const shell = assemble({ size: 1, role: 'shell' }, mesh, material, items)
  const eye = new Vector3(), ray = new Raycaster(eye, new Vector3(0, 0, -1))
  const sample = (obj, i) => {
    const word = obj.geometry.attributes.placement.array[i]
    return [(word >>> 20) & 63, 63 - (word >>> 26)]
  }
  function draw() {
    const frame = { blend: true }
    body.userData.filter(eye, 100, null, undefined, frame)
    shell.userData.filter(eye, 100, null, body.userData.active, frame)
    return Boolean(frame.pending)
  }
  for (let i = 1; i <= 10; i++) {
    assert.ok(draw())
    assert.equal(body.count, 1)
    assert.equal(shell.count, 2)
    assert.deepEqual(sample(body, 0), [0, i * 6])
    assert.deepEqual(sample(shell, 0), [i * 6, 63])
    assert.deepEqual(sample(shell, 1), [0, 63])
    const hits = []
    body.raycast(ray, hits)
    assert.equal(body.userData.item(hits[0].instanceId).seed, 19)
    assert.equal(shell.userData.item(1).seed, 7)
  }
  assert.ok(!draw())
  assert.equal(shell.count, 1)
  assert.equal(shell.userData.item(0).seed, 7)
  eye.set(80, 0, 0)
  assert.ok(draw())
  assert.deepEqual(sample(body, 0), [0, 57])
  assert.deepEqual(sample(shell, 0), [57, 63])
  for (let i = 0; i < 11; i++) draw()
  assert.equal(body.count, 0)
  assert.equal(shell.count, 2)
})

test('a rising cut follows the floor color while navigation keeps a continuous physical surface', () => {
  const terrain = districtGround(() => 10, new MeshBasicMaterial())
  const walks = walkways(terrain)
  const frame = new Matrix4()
  const leave = walks.mount([{ bounds: [0, 0, 6, 4], levels: [1, 1, 1, 1], opening: true }],
    { frame, inverse: frame, clip: [0, 0, 8, 8] })
  const { surfaceCount, surfaceCuts } = terrain.uniforms
  for (const amount of [0, .125, .25, .5, .75, 1]) {
    leave.show(amount)
    assert.equal(surfaceCount.value, Number(amount > 0))
    if (amount > 0) assert.equal(surfaceCuts.value.image.data[7], amount)
    assert.equal(walks.support(2, 2, 1, 10), 1)
  }
  leave()
  assert.equal(surfaceCount.value, 0)
  assert.equal(walks.support(2, 2, 1, 10), 10)
})

test('a resident fixture is ready when the camera turns back to its tile', () => {
  const items = cell([0, 0, -2, 1, 1, 0, 19, 0], [{}], 'lamp')
  items.first = 81711
  const body = assemble({ size: 1, error: .1 }, new BoxGeometry(), new MeshBasicMaterial(), items)
  const eye = new Vector3()
  for (let i = 0; i < 14; i++) {
    body.userData.filter(eye, 100, { intersectsBox: () => false }, undefined, { blend: true })
    assert.equal(body.count, 0)
  }
  const frame = { blend: true }
  body.userData.filter(eye, 100, null, undefined, frame)
  assert.equal(body.count, 1)
  assert.equal(body.geometry.attributes.placement.array[0], items.first)
  assert.equal(body.userData.active[0], 63)
  assert.ok(!frame.pending)
})
