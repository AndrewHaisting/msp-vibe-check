import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chicago, solar } from './sun.js'

test('the noon sun matches Minneapolis geometry at the solstices and equinox', () => {
  const latitude = 44.98, tilt = 23.44
  const highest = (month, day) => {
    let best = -90
    for (let minute = 0; minute < 180; minute += 2) best = Math.max(best, solar(chicago(2026, month, day, 11 + Math.floor(minute / 60), minute % 60)).elevation)
    return best
  }

  assert.ok(Math.abs(highest(6, 21) - (90 - latitude + tilt)) < .15)
  assert.ok(Math.abs(highest(12, 21) - (90 - latitude - tilt)) < .15)
  assert.ok(Math.abs(highest(3, 20) - (90 - latitude)) < .3)
})

test('Chicago clock time follows daylight saving', () => {
  assert.equal(new Date(chicago(2026, 7, 1, 12)).getUTCHours(), 17)
  assert.equal(new Date(chicago(2026, 1, 1, 12)).getUTCHours(), 18)
})
