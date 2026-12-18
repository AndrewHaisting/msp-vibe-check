// Measure height above the pool in seconds of travel. The two curves
// have the same value and slope at each join. Reversing takes the same
// time at any frame rate and still leaves full control around the bridge.
const deck = 36, city = 720, space = 10_000_000
const departure = deck / 12
// Slow the turn from the falls to downtown. At the bridge towers the
// climb changes from a steady 12 m/s to (y + 36)/6 metres per second.
const skyline = departure + 6 * Math.log((city + deck) / (2 * deck))
const offset = city - 2 * (city + deck) / 6
const orbit = skyline + 2 * Math.log((space - offset) / (city - offset))
const cruise = (space - offset) / 2

// Scenic pauses only. The free climb continues past the last one.
export const views = [
  [1.85, 'Grain Belt sign'],
  [45, 'Hennepin Bridge'],
  [95, 'St. Anthony Falls'],
  [190, 'Downtown'],
  [520, 'West River Parkway'],
  [1900, 'Street grid'],
  [7600, 'Chain of Lakes'],
  [18500, 'Twin Cities'],
  [56000, 'Mississippi River'],
  [360000, 'Horizon'],
  [18_000_000, 'Earth'],
]

export const climb = {
  clearAbove: deck,
  seconds(y) {
    if (y <= deck) return y / 12
    if (y <= city) return departure + 6 * Math.log((y + deck) / (2 * deck))
    if (y <= space) return skyline + 2 * Math.log((y - offset) / (city - offset))
    return orbit + (y - space) / cruise
  },
  height(t) {
    if (t <= departure) return t * 12
    if (t <= skyline) return 2 * deck * Math.exp((t - departure) / 6) - deck
    if (t <= orbit) return offset + (city - offset) * Math.exp((t - skyline) / 2)
    return space + (t - orbit) * cruise
  },
}

// A camera operator can turn and change lenses, but never changes the
// flight column. Angles are continuous through south, in scene coordinates.
// When space is tight the last column gives a different bearing,
// first for the sign and again looking down across the main span.
//                     metres   yaw   pitch   field   narrow yaw
const marks = [
  [         1.85,       0,     0,     0], // substituted with the opening
  [        17,      0.135, -0.053,   37,     0.093],
  [        45,      0.365, -0.30,    51,     0.176],
  [        68,      0.876, -0.313,   47,     0.749],
  [        95,       1.14, -0.181,   34],
  [       137,       1.87, -0.086,   44],
  [       190,      2.566, -0.018,   33],
  [       250,      2.619, -0.091,   34],
  [       375,      3.387, -0.832,   54,     3.209],
  [       520,      4.276, -Math.PI / 2, 44, 3.874],
  [       815,      4.322, -1.504,   56,     4.118],
  [      1900,      3.436, -1.412,   63],
  [      3200,      3.084, -1.256,   61],
  [      4600,       3.21, -1.135,   62],
  [     14000,       3.82, -1.375,   63],
  [     56000,       4.79, -1.14,    65],
  [    220000,       5.26, -0.61,    63],
  [    650000,       5.26, -0.68,    59],
  [   2600000,       5.26, -1.025,   58],
  [   9000000,       5.26, -1.517,   57],
  [  15000000,       5.26, -Math.PI / 2, 46],
  [  23000000,       5.26, -Math.PI / 2, 35],
]
const times = marks.map(([y]) => climb.seconds(y))

// Monotone cubic interpolation avoids overshooting a subject between marks.
function tangent(a, b) {
  return a * b <= 0 ? 0 : 2 * a * b / (a + b)
}

// Hold the horizontal field on phones, easing the last eight degrees
// into the wide-angle limit so the apparent zoom speed is continuous.
export function fieldOfView(aspect, landscape) {
  const slope = Math.tan(landscape * Math.PI / 360) * Math.max(1, 1.08 / aspect)
  const field = Math.atan(slope) * 360 / Math.PI
  if (field <= 88) return field
  const excess = Math.min(16, field - 88)
  return 88 + excess - excess * excess / 32
}

export function framing(aspect, height, start) {
  const t = climb.seconds(height)
  const end = times.length - 1
  let i = 0
  while (i < end - 1 && times[i + 1] < t) i++
  const dt = times[i + 1] - times[i]
  const u = Math.max(0, Math.min(1, (t - times[i]) / dt))
  const width = Math.max(0, Math.min(1, (aspect - 1.06) / 0.62))
  function interpolate(col) {
    function value(j) {
      if (!j) return start[col]
      const mark = marks[j]
      if (col === 1 && mark.length > 4) return mark[4] + (mark[1] - mark[4]) * width
      return mark[col]
    }
    const slope = j => (value(j + 1) - value(j)) / (times[j + 1] - times[j])
    const m = slope(i)
    const a = i ? tangent(slope(i - 1), m) : 0
    const b = i < end - 1 ? tangent(m, slope(i + 1)) : 0
    const base = value(i) + (value(i + 1) - value(i)) * u * u * (3 - 2 * u)
    return base + dt * u * (1 - u) * (a * (1 - u) - b * u)
  }
  return { yaw: interpolate(1), pitch: interpolate(2), fov: fieldOfView(aspect, interpolate(3)) }
}
