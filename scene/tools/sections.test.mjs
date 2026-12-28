import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { BufferGeometry, Float32BufferAttribute, Matrix4 } from 'three'
import { sections } from '../engine/sections.js'

function strip() {
  const geo = new BufferGeometry()
  const points = []
  for (const x of [1, 213, -168, 115, 3]) points.push(x, 2, 0, x + 1, 2, 1, x === 213 ? 309 : x + 1, 2, 0)
  geo.setAttribute('position', new Float32BufferAttribute(points, 3))
  geo.setIndex(points.map((_, i) => i).slice(0, points.length / 3))
  const source = geo.index.array
  const trim = sections(geo, new Matrix4().makeTranslation(22, 2, 0))
  function draw() {
    const { start, count } = geo.drawRange
    return Array.from(geo.index.array.slice(start, start + count))
  }
  return { source, trim, draw }
}

test('group whole triangles without changing the face lookup index', () => {
  const { source, trim, draw } = strip()
  trim((box) => box.min.x <= 26 && box.max.x >= 26)
  assert.deepEqual(draw(), [0, 1, 2, 12, 13, 14])
  assert.deepEqual(
    Array.from(source),
    Array.from({ length: 15 }, (_, i) => i),
  )
})

test('keep long faces, trim either end, restore full shadow coverage', () => {
  const { trim, draw } = strip()
  trim((box) => box.max.x > 330)
  assert.deepEqual(draw(), [3, 4, 5])
  trim((box) => box.min.x < -100)
  assert.deepEqual(draw(), [6, 7, 8])
  trim(() => false)
  assert.deepEqual(draw(), [])
  trim()
  assert.deepEqual(draw(), [6, 7, 8, 0, 1, 2, 12, 13, 14, 9, 10, 11, 3, 4, 5])
})
