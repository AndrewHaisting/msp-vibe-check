import test from 'node:test'
import assert from 'node:assert/strict'
import { strips } from '../scene/geography/lines.js'
import { indexGround } from '../scene/geography/ground.js'
import { nearPlane } from '../scene/navigation.js'

test('the two Sixth Avenue surfaces meet at one grade with their original road width', () => {
  const roads = []
  strips((type, half, line) => {
    if (line[0].x === 1000.1 && line[0].z === -653.9)
      roads.push([type, half, line.at(-1).z, ...new Set(line.map((p) => p.surface))])
  })
  assert.deepEqual(
    roads.sort((a, b) => b[2] - a[2]),
    [
      [0, 3.6, -622.7, 22],
      [0, 3.6, -701.7, 23],
    ],
  )
})

test('a lens just above the cobbles clears the ground without changing riding depth precision', () => {
  indexGround([994, 0.9, -669, 996, 0.9, -669, 995, 0.9, -671], [0, 1, 2], () => 0.9)
  const clip = (height) => nearPlane({ x: 995, y: 0.9 + height, z: -670 })
  for (const height of [0.1, 0.25, 0.55, 0.85]) assert.ok(clip(height) < height - 0.02)
  assert.equal(clip(1.7), 0.64)
})
