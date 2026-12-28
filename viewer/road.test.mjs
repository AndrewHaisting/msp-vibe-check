import test from 'node:test'
import assert from 'node:assert/strict'
import { roadway, island, downtown, avenueFloor } from '../scene/geography/hennepin-approaches.js'
import { grade, origin, skew, bend } from '../scene/geography/hennepin.js'

test('each carriageway reaches the crown and both approaches on the paved profile', () => {
  for (const side of [-1, 1]) {
    for (const [z, x, y, otherX, otherY] of [...island, ...downtown]) {
      const p = roadway(side, z)
      assert.ok(Math.abs(p.x - (side < 0 ? x : otherX)) < .04)
      assert.ok(Math.abs(p.y - (side < 0 ? y : otherY)) < .01)
    }
    for (const offset of [-4.29, -0.62, 3.36])
      for (let z = -51; z <= 260; z += .5) {
        const p = roadway(side, z, undefined, offset)
        const along = (p.x - origin) * Math.sin(skew) + z * Math.cos(skew)
        const across = (p.x - origin) * Math.cos(skew) - z * Math.sin(skew) - bend(along)
        assert.ok(Math.abs(across - side * (8.98 + offset)) < .001)
        assert.ok(Math.abs(p.y - grade(along) + .2355) < .001)
      }
  }
})

test('the abutments catch low flight while the two river channels stay open', () => {
  for (const side of [-1, 1]) {
    for (const z of [-350, -145, -85, 263, 310]) {
      const p = roadway(side, z)
      assert.equal(avenueFloor(p.x, z), p.y)
    }
    for (const z of [-250, -5, 95, 207]) {
      const p = roadway(side, z)
      assert.equal(avenueFloor(p.x, z), -Infinity)
    }
  }
})
