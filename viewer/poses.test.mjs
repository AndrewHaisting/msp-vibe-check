import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BoxGeometry, Matrix4, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { poseTable } from '../scene/engine/poses.js'
import { cell } from '../scene/engine/manifest.js'
import { assemble } from '../scene/engine/mesh.js'

test('all views share one pose per fitting and the inspector resolves filtered instance IDs', () => {
  const source = new BoxGeometry(1, 1, 1)
  const material = new MeshBasicMaterial()
  const batch = entries => cell(new Float32Array(entries.flat()), [{}], 'fixture')
  const left = batch(Array.from({ length: 256 }, (_, i) => [-100 - i, 0, -1, 1, 1, 0, 42, 0]))
  const right = batch([[40, 0, -2, 2, 1, 0, 17, 0], [0, 0, -2, 1, 0, 1.5, 29, 0]])
  const table = poseTable([{ cells: [left, right], size: 2 }])
  assert.equal(table.image.width, 512)
  assert.equal(table.image.height, 2)
  assert.equal(right.first, 256)
  const mesh = assemble({ lighting: {}, surface: 'hardware', size: 2, error: .02 }, source, material, right)
  mesh.userData.filter(new Vector3(0, 0, 0), 300)
  assert.equal(mesh.count, 1)
  assert.equal(mesh.geometry.attributes.placement.array[0], 257)
  const matrix = new Matrix4()
  mesh.getMatrixAt(0, matrix)
  assert.deepEqual(new Vector3(0, 1, 1).applyMatrix4(matrix).toArray(), [.75, .5, -2])
  assert.deepEqual([...table.image.data.subarray(257 * 8, 257 * 8 + 6)], [0, 0, -2, .5, 0, .75])
  const hits = []
  mesh.raycast(new Raycaster(new Vector3(), new Vector3(0, 0, -1)), hits)
  assert.equal(mesh.userData.item(hits[0].instanceId).seed, 29)
  assert.equal(hits[0].distance, 1.625)
  mesh.userData.filter(new Vector3(40, 0, 0), 300)
  assert.equal(mesh.count, 1)
  assert.equal(mesh.userData.item(0).seed, 17)
  assert.equal(mesh.geometry.attributes.placement.array[0], 256)
  assert.equal(mesh.geometry.index, source.index)
  let released = 0
  mesh.geometry.addEventListener('dispose', ({ target }) => {
    assert.equal(target.index, null)
    assert.deepEqual(Object.keys(target.attributes), ['placement'])
    released++
  })
  mesh.dispose()
  assert.equal(released, 1)
  assert.equal(source.index.count, 36)
  table.dispose()
  source.dispose()
  material.dispose()
})

test('a table spans models with different dimensions and retains local indices for static draws', () => {
  const styles = [{ disk: 0xffbc01 }, { disk: 0x270a09 }]
  const flower = cell([1, 2, 3, .39, 2, 0, 0, 1], styles, 'rays')
  const stool = cell([0, 0, -2, .46, 1, 0, 8, 0], [{}], 'seat')
  const table = poseTable([{ cells: [flower], size: .78 }, { cells: [stool], size: .46 }])
  assert.equal(flower.first, 0)
  assert.equal(stool.first, 1)
  assert.deepEqual(Array.from(table.image.data.subarray(3, 8)), [.5, 1, 0, 0, 0x270a09])
  assert.deepEqual(Array.from(table.image.data.subarray(11, 16)), [1, 1, 0, 8, 0xffffff])
  const source = new BoxGeometry()
  const mesh = assemble({ size: .46, error: 0, surface: 'skin' }, source, undefined, stool)
  assert.equal(mesh.geometry.attributes.placement.array[0], 1)
  assert.equal(mesh.userData.item(0).model, 'seat')
  assert.equal(mesh.userData.item(0).seed, 8)
  assert.equal(poseTable([]), null)
  mesh.dispose()
  table.dispose()
  source.dispose()
})

test('one drawn copy owns shared buffers through eviction and context restoration', () => {
  const source = new BoxGeometry()
  const group = cell([0, 0, -2, 1, 1, 0, 0, 0], [{}], 'piece')
  const batch = () => assemble({ size: 1, surface: 'skin' }, source, undefined, group)
  let shared = 0, privateOnly = 0
  for (let cycle = 1; cycle <= 2; cycle++) {
    const hidden = batch(), first = batch(), second = batch()
    for (const mesh of [first, second]) {
      mesh.geometry.addEventListener('dispose', ({ target }) => {
        if (!target.index) {
          assert.deepEqual(Object.keys(target.attributes), ['placement'])
          privateOnly++
        } else {
          assert.equal(target.index, source.index)
          assert.equal(target.attributes.position, source.attributes.position)
          shared++
        }
      })
      mesh.onBeforeRender()
    }
    first.dispose()
    second.dispose()
    hidden.dispose()
    assert.equal(privateOnly, cycle)
    assert.equal(shared, cycle - 1)
    source.dispose()
    source.dispose()
    assert.equal(shared, cycle)
  }
})
