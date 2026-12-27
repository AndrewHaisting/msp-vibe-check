import test from 'node:test'
import assert from 'node:assert/strict'
import { crossingHeight, clearFloors, deckFloor } from '../trails/deck-floor.js'

test('follow a curved crossing across cell boundaries without obstructing the river', () => {
  clearFloors()
  const rows = Array.from({ length: 180 }, (_, i) =>
    [-1, 1].map((d) => [2.3 * Math.sin(i * 0.11) + d * 3, 11 + i * 0.041, i - 76]),
  )
  deckFloor(rows)
  for (let i = 0; i < 179; i++) {
    for (const t of [0, 0.1, 0.5, 0.96, 1]) {
      const x = rows[i][0][0] * (1 - t) + rows[i + 1][0][0] * t + 3
      const z = rows[i][0][2] + t
      const h = 11 + 0.041 * (i + t)
      for (const u of [-3, -2, 0, 2, 3]) assert.ok(Math.abs(crossingHeight(x + u, z, h + 0.3) - h) < 0.0001)
      assert.equal(crossingHeight(x, z, h - 3), -Infinity)
      assert.equal(crossingHeight(x + 3.01, z, h + 0.3), -Infinity)
    }
  }
})

test('choose a reachable level on a stacked deck and clear it when rebuilding', () => {
  clearFloors()
  for (const y of [8, 12.5]) {
    deckFloor([
      [
        [2, y, -2],
        [-3, y, -2],
      ],
      [
        [2, y, 41],
        [-3, y, 41],
      ],
      [
        [2, y, 41],
        [-3, y, 41],
      ],
    ])
  }
  assert.equal(crossingHeight(-1, 3, 2), -Infinity)
  assert.equal(crossingHeight(-1, 3, 9.7), 8)
  assert.equal(crossingHeight(-1, 3, 12.4), 12.5)
  assert.equal(crossingHeight(-1, 3, 67), 12.5)
  clearFloors()
  assert.equal(crossingHeight(-1, 3, 50), -Infinity)
})
