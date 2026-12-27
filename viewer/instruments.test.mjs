import test from 'node:test'
import assert from 'node:assert/strict'
import { elevation } from './elevation.js'

test('altitudes carry the units on both sides of the metre to kilometre change', () => {
  assert.equal(elevation(1.85), '1.85 m')
  assert.equal(elevation(45), '45 m')
  assert.equal(elevation(1400), '1.4 km')
  assert.equal(elevation(18_000_000), '18,000 km')
})
