import test from 'node:test'
import assert from 'node:assert/strict'
import { conditions, dates, minneapolisTime, solarPosition } from '../scene/environment/calendar.js'

test('Minneapolis sun agrees with pressure-free PyEphem 4.2.1 angles within 0.05 degrees', () => {
  for (const [stamp, bearing, height] of [
    [dates.june, 279.762882, 24.058441], [dates.august, 244.13014, 46.983167],
    [dates.september, 225.910583, 34.907895], ['2026-06-21T18:15Z', 180.045125, 68.450319],
  ]) {
    const { direction, azimuth, elevation } = solarPosition(stamp)
    assert.ok(Math.abs(bearing - azimuth) < .05)
    assert.ok(Math.abs(height - elevation) < .05)
    assert.ok(Math.abs(direction.length() - 1) < 1e-10)
    const east = .5197 * direction.x - .8543 * direction.z
    const north = -.8543 * direction.x - .5197 * direction.z
    assert.ok(Math.abs((360 + Math.atan2(east, north) * 180 / Math.PI) % 360 - bearing) < .05)
  }
  assert.throws(() => solarPosition('invalid'), /Invalid/)
})

test('Central wall time rejects spring gaps and invalid dates and chooses the first fall occurrence', () => {
  assert.equal(minneapolisTime('2026-03-08T02:30'), null)
  assert.equal(minneapolisTime('2026-02-29T02:30'), null)
  assert.equal(minneapolisTime('2026-11-01T01:30'), '2026-11-01T06:30:00.000Z')
  assert.equal(minneapolisTime('2026-12-21T00:00'), '2026-12-21T06:00:00.000Z')
  const dark = conditions(new URLSearchParams('when=2026-12-21T00:00'))
  assert.ok(dark.night && dark.solar.elevation < 0 && dark.light.y > 0 && dark.bare)
})

test('shadows of a meter pole agree with independent PyEphem bearings and lengths', () => {
  for (const [when, bearing, angle] of [
    ['2026-12-21T12:00', 177.22781, 21.52609],
    ['2026-03-20T08:00', 97.04006, 6.94776],
    ['2026-10-10T16:00', 230.3881, 24.29679],
  ]) {
    const { light } = conditions(new URLSearchParams({ when }))
    const x = -light.x / light.y, z = -light.z / light.y
    const east = .5197 * x - .8543 * z, north = -.8543 * x - .5197 * z
    assert.ok(Math.abs(180 + Math.atan2(east, north) * 180 / Math.PI - bearing) < .05)
    assert.ok(Math.abs(Math.hypot(x, z) * Math.tan(angle * Math.PI / 180) - 1) < .002)
  }
})
