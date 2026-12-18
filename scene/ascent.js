// Measure height above the pool in seconds of travel. The two curves
// have the same value and slope at each join. Reversing takes the same
// time at any frame rate and still leaves full control around the bridge.
const deck = 36, city = 720, space = 10_000_000
const departure = deck / 12
const skyline = departure + 3 * Math.log(city / deck)
const offset = city - 2 * (city / 3)
const orbit = skyline + 2 * Math.log((space - offset) / (city - offset))
const cruise = (space - offset) / 2

// Scenic pauses only. The free climb continues past the last one.
export const views = [
  [1.85,'Grain Belt sign'],
  [45,'Hennepin Bridge'],
  [110,'St. Anthony Falls'],
  [275,'Downtown'],
  [1400,'Street grid'],
  [7600,'Chain of Lakes'],
  [18500,'Twin Cities'],
  [56000,'Mississippi River'],
  [360000,'Horizon'],
  [18_000_000,'Earth'],
]

export const climb = {
  clearAbove: deck,
  seconds(y) {
    if (y <= deck) return y / 12
    if (y <= city) return departure + 3 * Math.log(y / deck)
    if (y <= space) return skyline + 2 * Math.log((y - offset) / (city - offset))
    return orbit + (y - space) / cruise
  },
  height(t) {
    if (t <= departure) return t * 12
    if (t <= skyline) return deck * Math.exp((t - departure) / 3)
    if (t <= orbit) return offset + (city - offset) * Math.exp((t - skyline) / 2)
    return space + (t - orbit) * cruise
  },
}

// A camera operator can turn and change lenses, but never changes the
// flight column. Angles are continuous through south, in scene coordinates.
//                     metres   yaw   pitch   vertical field in landscape
const marks = [
  [         1.85,       0,     0,     0], // substituted with the opening
  [        17,      0.135, -0.053,   37],
  [        45,      0.365, -0.30,    51],
  [        88,       0.94, -0.59,    57],
  [       160,       1.88, -0.31,    53],
  [       275,       2.58, -0.132,   39],
  [       580,       2.69, -0.40,    52],
  [      1400,       2.82, -0.863,   59],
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

export function framing(aspect, height, start) {
  const t = climb.seconds(height)
  const end = times.length - 1
  let i = 0
  while (i < end - 1 && times[i + 1] < t) i++
  const dt = times[i + 1] - times[i]
  const u = Math.max(0, Math.min(1, (t - times[i]) / dt))
  function interpolate(col) {
    const value = j => j ? marks[j][col] : start[col]
    const slope = j => (value(j + 1) - value(j)) / (times[j + 1] - times[j])
    const m = slope(i)
    const a = i ? tangent(slope(i - 1), m) : 0
    const b = i < end - 1 ? tangent(m, slope(i + 1)) : 0
    const base = value(i) + (value(i + 1) - value(i)) * u * u * (3 - 2 * u)
    return base + dt * u * (1 - u) * (a * (1 - u) - b * u)
  }
  const angle = interpolate(3) * Math.PI / 360
  const fov = Math.min(96, Math.atan(Math.tan(angle) * Math.max(1, 1.08 / aspect)) * 360 / Math.PI)
  return { yaw: interpolate(1), pitch: interpolate(2), fov }
}
