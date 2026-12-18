import test from 'node:test'
import assert from 'node:assert/strict'
import { Float32BufferAttribute } from 'three'
import { gridHeight } from '../scene/river/ground.js'
import { railGround } from '../scene/river/rail-bed.js'

// Twist the grid. Bilinear filtering would disagree with the diagonal
// seen by the renderer. Check that both vertex orders use the same cut.
for (const rowMajor of [false, true]) {
  test('a sloping ground strip follows its triangles in ' + (rowMajor ? 'row' : 'column') + ' order', () => {
    const a = [1, 2, 5],
      b = [1, 4, 1],
      c = [3, 10, 6],
      d = [3, 6, 2]
    const p = new Float32BufferAttribute((rowMajor ? [b, d, a, c] : [a, b, c, d]).flat(), 3)
    const height = gridHeight(p, 2, 2, rowMajor)
    for (const [x, y, z] of [a, b, c, d]) assert.equal(height(x, z), y)
    assert.equal(height(2, 3.5), 4)
    assert.equal(height(2, 4.5), 5)
    assert.equal(height(2, 2.5), 4.5)
    assert.equal(height(0.999, 3.5), -Infinity)
    assert.equal(height(2, 5.6), -Infinity)
    assert.equal(height(2, 1.4), -Infinity)
  })
}
test('rail embankments stop at the two river channels and leave the underpass open', () => {
  const at = (t) => railGround(-246.02 - 0.204 * t, 42.2 + 0.979 * t)
  for (const t of [-390, -260, -146, -14, 176]) assert.ok(at(t) > 6 && at(t) < 8)
  for (const t of [-330, 0, 26, 57, 116]) assert.equal(at(t), -Infinity)
  assert.ok(railGround(-254, -103) > 14)
})
