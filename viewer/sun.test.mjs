import test from 'node:test'
import assert from 'node:assert/strict'
import { dates, solarPosition } from '../scene/engine/sun.js'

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
