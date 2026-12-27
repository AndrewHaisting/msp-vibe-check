import assert from 'node:assert/strict'
import { test } from 'node:test'
import { atLocalTime, chicago, localTime, solar, sunCrossings } from './sun.js'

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

test('sunrise and sunset match the published times at the solstices', () => {
  const near = (minute, hour, past) => assert.ok(Math.abs(minute - hour * 60 - past) <= 2, `${minute} is not ${hour}:${past}`)
  const summer = sunCrossings({ year: 2026, day: 172 }), winter = sunCrossings({ year: 2026, day: 355 })
  near(summer.sunrise, 5, 26)
  near(summer.sunset, 21, 3)
  near(winter.sunrise, 7, 48)
  near(winter.sunset, 16, 34)
})

test('a local date and time survive the trip through a real date all year', () => {
  for (let day = 1; day <= 365; day += 7) {
    const local = { year: 2026, day, minute: 60 * 9 + 5 }
    assert.deepEqual(localTime(atLocalTime(local)), local)
  }
})
