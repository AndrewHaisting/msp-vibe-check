import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4, MeshBasicMaterial, Vector3 } from 'three'
import { walkways } from '../scene/geography/floors.js'
import { walkSurface, openings, checkGround } from '../scene/engine/ownership.mjs'
import { districtGround } from '../scene/engine/grade.js'
import { author } from '../scene/engine/author.mjs'
import { stairs } from './fixtures/stairwell.mjs'
import { constrain } from '../scene/navigation.js'

const frame = new Matrix4().makeRotationY(.32).setPosition(-512, 0, -2048)
const block = { frame, inverse: frame.clone().invert() }
const point = (x, y, z) => new Vector3(x, y, z).applyMatrix4(frame)

test('floor declarations reject invalid levels and require cuts below grade', () => {
  const site = { id: 'courthouse', floor: 10 }
  const box = [0, 0, 3, 9]
  assert.throws(() => walkSurface(box, NaN), /floor/)
  assert.throws(() => walkSurface([1, 2, 3, 2], 10), /floor/)
  assert.throws(() => walkSurface(box, [1, 2, 3]), /floor/)
  assert.throws(() => openings([walkSurface(box, 9)], site), /opening/)
  assert.throws(() => openings([walkSurface(box, 11)], site, x => 10 + x), /opening/)
  assert.deepEqual(openings([walkSurface(box, 9, { opening: true })], site), [box])
})

test('rotated ground parcels may share an edge but not area, including basement openings', () => {
  const site = { id: 'a', origin: [300, -440], heading: .52, graded: true, coverage: [-4, -10, 4, 10] }
  const at = d => [300 + Math.cos(.52) * d, -440 - Math.sin(.52) * d]
  const adjacent = { ...site, id: 'b', origin: at(8) }
  checkGround([site, adjacent])
  assert.throws(() => checkGround([site, { ...adjacent, origin: at(7.999) }]), /a and b/)
  assert.throws(() => checkGround([site, { ...adjacent, heading: 0 }]), /a and b/)
  assert.throws(() => checkGround([site, { ...adjacent, graded: false, openings: [[-6, -1, -3, 1]] }]), /a and b/)
  checkGround([site, { ...adjacent, graded: false }])
})

test('the terrain uses a growing cut table with independent releases and half-open tile bounds', () => {
  const ground = districtGround(() => 12, new MeshBasicMaterial())
  const { surfaceCuts, surfaceCount } = ground.uniforms
  const entries = Array.from({ length: 41 }, (_, i) =>
    ground.cut([i, 1, i + 1, 5], block.inverse, [i * 4, 0, i * 4 + 4, 4]))
  assert.equal(surfaceCount.value, 41)
  assert.ok(surfaceCuts.value.image.height >= 41)
  for (const [i, release] of entries.entries()) if (i % 2) release()
  assert.equal(surfaceCount.value, 21)
  for (let i = 0; i < 21; i++) {
    const { data } = surfaceCuts.value.image, p = point(i * 2 + .5, 8, 3)
    const row = i * 12
    assert.deepEqual(Array.from(data.slice(row, row + 4)), [i * 8, 0, i * 8 + 4, 4])
    for (const k of [row + 4, row + 8])
      assert.ok(Math.abs(p.x * data[k] + p.z * data[k + 1] + data[k + 2] - .5) < .0002)
  }
  for (const release of entries) release()
  assert.equal(surfaceCount.value, 0)
})

test('a shared survey coalesces full rows without cutting a released tile', () => {
  const ground = districtGround(() => 12, new MeshBasicMaterial())
  const { surfaceCuts, surfaceCount } = ground.uniforms
  const patch = ground.survey({ ...block, coverage: [-100, -100, 100, 100], floor: 10 }, [2, 2, 'AAAAAAAAAAA='])
  const releases = []
  for (let z = -2; z < 3; z++) for (let x = -3; x < 4; x++)
    releases.push(patch.claim([x, z, x + 1, z + 1]))
  assert.equal(surfaceCount.value, 1)
  assert.deepEqual([...surfaceCuts.value.image.data.slice(0, 4)], [-3, -2, 4, 3])
  releases[17]()
  assert.equal(surfaceCount.value, 4)
  for (let i = 0; i < 4; i++) {
    const [x, z, u, v] = surfaceCuts.value.image.data.slice(i * 12, i * 12 + 4)
    assert.ok(u <= 0 || v <= 0 || x > 0 || z > 0)
  }
  for (const release of releases) release()
  assert.equal(surfaceCount.value, 0)
})

test('a rotated sloping landing shared across tile edges releases only its own half', () => {
  const walks = walkways()
  const ramp = walkSurface([-10, -1, 10, 1], [10, 14, 10, 14])
  const west = walks.mount([ramp], { ...block, clip: [-640, -2200, -512, -1900] })
  const east = walks.mount([ramp], { ...block, clip: [-512, -2200, -384, -1900] })
  const sample = u => {
    const { x, z } = point(u, 0, 0)
    return walks.support(x, z, 20, 0)
  }
  for (let u = -10; u <= 10; u += .1) assert.ok(Math.abs(sample(u) - (12 + u * .2)) < .0001)
  west()
  assert.equal(sample(-.001), 0)
  assert.ok(Math.abs(sample(0) - 12) < 1e-10)
  east()
  assert.equal(sample(0), 0)
})

test('walking follows both flights of stairs, allows a lower storey and leaves vertical flight free', () => {
  const { walks: surfaces } = author(stairs.recipe)
  const floors = walkways()
  const remove = floors.mount(surfaces, block)
  const go = (from, to) => {
    constrain(to, from, floors)
    return to
  }
  function check(y, target) {
    assert.ok(Math.abs(y - target - 1.64) < 1e-6, 'eye ' + y + ' on ' + target)
  }
  for (const speed of [.033, .2, .5, .96]) for (const z of [0, 4]) {
    let p = point(-4, 11.64, z)
    for (let x = -4; x < 6; x += speed) p = go(p, point(x, p.y, z))
    check(p.y, z ? 6.8 : 13.2)
    for (let x = 6; x >= -4; x -= speed) p = go(p, point(x, p.y, z))
    check(p.y, 10)
  }
  const low = point(5, 11.64, 0)
  check(go(low, point(5.5, 11.3, 0)).y, 10)
  assert.equal(go(low, point(5, 12.5, 0)).y, 12.5)
  remove()
  assert.equal(floors.near(low.x, low.z), false)
})
