const rad = Math.PI / 180
export const place = { latitude: 44.985378, longitude: -93.264884 }
const north = Math.atan2(.8543, .5197)

export function solar(date, { latitude, longitude } = place) {
  const days = date.getTime() / 864e5 + 2440587.5 - 2451545
  const century = days / 36525
  const mean = (280.46646 + century * (36000.76983 + century * .0003032)) % 360
  const anomaly = (357.52911 + century * (35999.05029 - .0001537 * century)) * rad
  const center = Math.sin(anomaly) * (1.914602 - century * (.004817 + .000014 * century)) + Math.sin(2 * anomaly) * (.019993 - .000101 * century) + Math.sin(3 * anomaly) * .000289
  const omega = (125.04 - 1934.136 * century) * rad
  const lambda = (mean + center - .00569 - .00478 * Math.sin(omega)) * rad
  const tilt = (23.439291 - century * .0130042 + .00256 * Math.cos(omega)) * rad
  const declination = Math.asin(Math.sin(tilt) * Math.sin(lambda))
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(lambda), Math.cos(lambda))
  const sidereal = (280.46061837 + 360.98564736629 * days + .000387933 * century * century) * rad
  const hour = sidereal + longitude * rad - ascension
  const phi = latitude * rad
  const elevation = Math.asin(Math.sin(phi) * Math.sin(declination) + Math.cos(phi) * Math.cos(declination) * Math.cos(hour))
  const azimuth = Math.atan2(-Math.sin(hour), Math.tan(declination) * Math.cos(phi) - Math.sin(phi) * Math.cos(hour))
  const altitude = elevation / rad
  const lift = altitude > 85 ? 0 : altitude > -1 ? 1.02 / Math.tan((altitude + 10.3 / (altitude + 5.11)) * rad) / 60 : 0
  return { azimuth: (azimuth / rad % 360 + 360) % 360, elevation: altitude + lift }
}

export function direction({ azimuth, elevation }) {
  const east = Math.sin(azimuth * rad) * Math.cos(elevation * rad), up = Math.sin(elevation * rad), away = Math.cos(azimuth * rad) * Math.cos(elevation * rad)
  const c = Math.cos(north), s = Math.sin(north)
  return [east * c - away * s, up, -east * s - away * c]
}

export function chicago(year, month, day, hour, minute = 0) {
  const first = new Date(Date.UTC(year, 2, 1)).getUTCDay(), march = 1 + (7 - first) % 7 + 7
  const start = new Date(Date.UTC(year, 10, 1)).getUTCDay(), november = 1 + (7 - start) % 7
  const stamp = month * 100 + day + hour / 24
  const summer = stamp >= 300 + march + 2 / 24 && stamp < 1100 + november + 2 / 24
  return new Date(Date.UTC(year, month - 1, day, hour + (summer ? 5 : 6), minute))
}

export function yearDay(date) {
  const local = new Date(date.getTime() - 6 * 36e5)
  return Math.floor((local.getTime() - Date.UTC(local.getUTCFullYear(), 0, 0)) / 864e5)
}

const wall = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })

export function localTime(date) {
  const { year, month, day, hour, minute } = Object.fromEntries(wall.formatToParts(date).map(({ type, value }) => [type, Number(value)]))
  return { year, day: Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 0)) / 864e5), minute: hour * 60 + minute }
}

export function atLocalTime({ year, day, minute }) {
  const date = new Date(Date.UTC(year, 0, day))
  return chicago(year, date.getUTCMonth() + 1, date.getUTCDate(), Math.floor(minute / 60), minute % 60)
}

const horizon = -.27

export function sunCrossings({ year, day }) {
  const up = minute => solar(atLocalTime({ year, day, minute })).elevation > horizon
  const minutes = Array.from({ length: 1440 }, (_, minute) => minute)
  const sunrise = minutes.find(minute => up(minute))
  return { sunrise, sunset: minutes.find(minute => minute > sunrise && !up(minute)) }
}
