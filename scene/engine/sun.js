import { Vector3 } from 'three'

export const dates = {
  june: '2026-06-21T18:30:00-05:00',
  august: '2026-08-01T16:00:00-05:00',
  september: '2026-09-22T15:30:00-05:00',
}

export function solarPosition(instant) {
  const rad = Math.PI / 180
  const latitude = 44.9861386 * rad
  const days = (Date.parse(instant) - Date.UTC(2000, 0, 1, 12)) / 86400000
  if (!Number.isFinite(days)) throw Error('Invalid solar time')
  const { sin, cos, asin, atan2 } = Math
  const anomaly = (357.529 + .98560028 * days) * rad
  const longitude = (280.459 + .98564736 * days + 1.915 * sin(anomaly) + .02 * sin(2 * anomaly)) * rad
  const tilt = (23.439 - .00000036 * days) * rad
  const ascension = atan2(cos(tilt) * sin(longitude), cos(longitude))
  const declination = asin(sin(tilt) * sin(longitude))
  const sidereal = (18.697375 + 24.065709824279 * days) % 24
  const hour = (sidereal * 15 - 93.2634441) * rad - ascension
  const east = -sin(hour) * cos(declination)
  const up = cos(hour) * cos(declination) * cos(latitude) + sin(declination) * sin(latitude)
  const north = sin(declination) * cos(latitude) - sin(latitude) * cos(hour) * cos(declination)
  const norm = Math.hypot(.5197, .8543)
  return {
    elevation: asin(up) / rad,
    azimuth: (360 + atan2(east, north) / rad) % 360,
    direction: new Vector3((.5197 * east - .8543 * north) / norm, up, (-.8543 * east - .5197 * north) / norm),
  }
}
