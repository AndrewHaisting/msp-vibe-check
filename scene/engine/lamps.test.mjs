import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lampGrid, poolSmall } from './lamps.js'

const lamp = (x, y, z, { reach = 1.5, light = [1, .5, .25], run = [0, 0, 0] } = {}) => [x, y, z, reach, ...light, -2, 0, -1, 0, 0, ...run, 0]
const tile = lamps => ({ tile: { lamps: Float32Array.from(lamps.flat()) }, low: [-50, -50, -50], high: [50, 50, 50] })

test('small lamps pool into soft ones that keep their combined light, and large lamps pass through', () => {
  const large = lamp(5, 5, 5, { reach: 20 })
  const pooled = poolSmall(Float32Array.from([lamp(.5, .5, .5), lamp(1, .5, .5), large, lamp(9, .5, .5)].flat()))
  assert.equal(pooled.length, 3 * 16)
  assert.deepEqual([...pooled.subarray(0, 16)], [...Float32Array.from(large)])
  const near = pooled.subarray(16, 32)
  assert.deepEqual([...near.subarray(4, 7)], [2, 1, .5])
  assert.ok(near[0] > .5 && near[0] < 1 && near[11] > 0 && near[3] > 3)
})

test('a crowded block is sorted in small slices, and the picture keeps the old light until the new one is ready', () => {
  const uniforms = {}, grid = lampGrid(uniforms), eye = { x: 0, y: 0, z: 0 }
  const crowd = Array.from({ length: 6000 }, (_, i) => lamp((i % 100) * 2 - 99, 0, Math.floor(i / 100) * 2 - 59))
  const before = uniforms.lampBook.value.image.data
  grid.begin([tile(crowd)], eye)
  let count, slices = 0
  while (grid.busy) {
    assert.equal(uniforms.lampBook.value.image.data, before)
    count = grid.advance(0)
    slices++
  }
  assert.ok(slices > 100)
  assert.ok(count > 1500 && count <= 4095)
  const closest = uniforms.lampBook.value.image.data
  assert.ok(Math.hypot(closest[0], closest[2]) < 2)
  assert.ok(uniforms.closeCells.value.image.data.some(id => id > 0))
  assert.ok(uniforms.lampCells.value.image.data.some(id => id > 0))
})
