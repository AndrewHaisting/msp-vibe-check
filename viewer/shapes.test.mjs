import assert from 'node:assert/strict'
import test from 'node:test'
import { batches, meshPages, primitive } from '../scene/engine/primitives.mjs'
import { readShape } from '../scene/engine/shapes.js'
import { readIndices, writeIndices } from '../scene/engine/arrays.js'

test('weld all attributes but keep separate seams, winding and source ranges', () => {
  const layout = { surface: 'test', attributes: { position: 3, tint: 1 } }
  const a = [0, 0, 0, .5], b = [1, 0, 0, .5], c = [1, 1, 0, .5]
  const d = [1, 0, 0, .25], e = [1, 1, -0, .5]
  const faces = [[a, b, c], [c, b, a], [a, d, e]]
  const rows = faces.map((points, i) =>
    primitive(layout, new Float32Array(points.flat()), [0, 1, 2], i < 2 ? 'front' : 'back'))
  const groups = batches(rows)
  const original = groups[0].data.slice()
  const buffers = []
  const [page] = meshPages(groups, bytes => buffers.push(bytes))
  assert.equal(page.count, 5)
  assert.equal(page.triangles, 3)
  assert.deepEqual(page.ends, [2, 3])
  assert.deepEqual(page.sources, ['front', 'back'])
  assert.deepEqual(groups[0].data, original)
  const shape = readShape(page, buffers[0])
  const { position, tint } = shape.attributes
  const drawn = Array.from(shape.index.array, i => [position.getX(i), position.getY(i), position.getZ(i), tint.getX(i)])
  assert.deepEqual(drawn, faces.flat())
})

test('index differences wrap at 16 bits and reject missing vertices', () => {
  const index = new Uint16Array([0, 65534, 2, 2, 257, 0])
  const packet = new Uint8Array(7 + index.byteLength)
  writeIndices(packet, 7, index)
  assert.deepEqual(readIndices(packet, 7, index.length, 65535), index)
  assert.throws(() => readIndices(packet, 7, index.length, 65534), /Invalid index/)
})
