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

export function minneapolisTime(local) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local)) return null
  const format = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  })
  for (const offset of ['-05:00', '-06:00']) {
    const date = new Date(local + offset)
    if (Number.isFinite(+date) && format.format(date).replace(' ', 'T') === local) return date.toISOString()
  }
  return null
}

export function conditions(query) {
  const key = query.get('sun')
  const local = query.get('when')
  const custom = minneapolisTime(local)
  const instant = custom ?? (Object.hasOwn(dates, key) ? dates[key] : null)
  const solar = instant && solarPosition(instant)
  const night = solar?.elevation < 0
  const light = !solar || night ? new Vector3(-.44534, .43101, .78475).normalize() : solar.direction.clone()
  if (solar && !night && solar.elevation < 3) {
    light.y = 0
    light.normalize().setY(Math.tan(Math.PI / 60)).normalize()
  }
  const month = Number((custom ? local : instant)?.slice(5, 7) ?? 7)
  const day = Number((custom ? local : instant)?.slice(8, 10) ?? 15)
  const autumn = month === 9 ? Math.max(0, (day - 16) / 21) : month === 10 ? Math.min(1, (day + 14) / 21) : 0
  return { instant, solar, night, light, month, autumn, bare: month < 5 || month > 10 }
}

export const environment = conditions(new URLSearchParams(globalThis.location?.search))
