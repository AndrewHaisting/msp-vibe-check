export const axes = [
  0, 17.5, 39.8, 64.2, 90, 114.8, 139.8, 165.4, 192, 221.3, 281.7, 312.7, 346.5, 378.3, 408.4, 433.7, 460.1,
  487, 513.7, 540.1, 567.1, 593.2, 618.3,
]
const way = [
  [698.3, -12.1],
  [721.4, -24.2],
  [740.2, -35.2],
  [749.8, -41.1],
  [759.3, -47.9],
  [771.7, -58],
  [787.3, -71.5],
  [796.2, -80.2],
  [803.8, -88.2],
  [811.1, -97.2],
  [820, -108.7],
  [825.9, -116.6],
  [832, -125.7],
  [837.7, -135.2],
  [842.6, -143.9],
  [852.9, -163.8],
  [872.3, -221],
  [985.9, -560.2],
]

const stops = [...axes, 640]

function center(d) {
  for (let i = 1; i < way.length; i++) {
    const [x, z] = way[i - 1]
    const dx = way[i][0] - x,
      dz = way[i][1] - z
    const len = Math.hypot(dx, dz)
    if (d <= len || i === way.length - 1) return [x + (dx * d) / len, z + (dz * d) / len]
    d -= len
  }
}

const axis = stops.map((s) => {
  const [x, z] = center(s)
  const [a, b] = center(s - 0.1)
  const [p, q] = center(s + 0.1)
  const r = 1.482 / Math.hypot(p - a, q - b)
  return [x - (q - b) * r, z + (p - a) * r]
})
const directions = axis.map((_, i) => {
  const a = Math.max(0, i - 1),
    b = Math.min(axis.length - 1, i + 1)
  return axis[b].map((v, k) => (v - axis[a][k]) / (stops[b] - stops[a]))
})
function segment(i) {
  const n = stops[i + 1] - stops[i]
  return (s) => {
    const t = (s - stops[i]) / n
    return axis[i].map(
      (v, k) =>
        v +
        (axis[i + 1][k] - v) * t * t * (3 - 2 * t) +
        n * t * (1 - t) * ((1 - t) * directions[i][k] - t * directions[i + 1][k]),
    )
  }
}
const lines = axes.map((_, i) => segment(i))
export function trace(s) {
  const i = stops.findIndex((t) => t > s)
  return lines[i < 0 ? lines.length - 1 : Math.max(0, i - 1)](s)
}
export function chord(a, b) {
  const [x, z] = trace(a),
    [X, Z] = trace(b)
  const length = Math.hypot(X - x, Z - z)
  const dx = (X - x) / length,
    dz = (Z - z) / length
  const point = (u, h, t) => [x + dx * t + dz * u, h, z + dz * t - dx * u]
  return { length, point, dx, dz }
}

export function stoneLevel(s) {
  return (
    1.199 +
    0.337 * Math.min(1, Math.max(0, (74 - s) / 34.2)) +
    0.091 * Math.max(0, 1 - Math.abs(s - 251.5) / 30.2)
  )
}
export function stoneWidth(s) {
  return 4.485 + 1.519 * Math.max(0, Math.min(1, (s - 221.3) / 1.32, (281.7 - s) / 1.32))
}

export function atStone(s) {
  const [x, z] = trace(s)
  const { dx, dz } = chord(s - 0.004, s + 0.004)
  const width = stoneWidth(s),
    y = stoneLevel(s)
  const point = (u, height = 0, t = 0) => [x + dz * u + dx * t, y + height, z - dx * u + dz * t]
  return { point, y, dx, dz, width, x, z }
}

export const lamps = [
  3.6, 16.5, 31, 45, 60.5, 71.4, 85.7, 99.3, 112.2, 125.6, 139.5, 153, 166, 179.5, 193.5, 206.5, 226.4, 237.9,
  250.2, 264.5, 278.6, 297.6, 312.7, 329.7, 345, 362.1, 378.4, 393.5, 406.3, 419.9, 432.7, 446.4, 459.1, 473,
  485.3, 499.5, 511.7, 526.2, 538.2, 552.1, 565.4, 578.8, 591.8, 605.4, 619, 635.8,
]

const spans = [...axes.slice(0, 10), 222.62, 251.5, 280.38, ...axes.slice(10), 640]
export const bays = [0]
for (let i = 1; i < spans.length; i++) {
  const a = spans[i - 1],
    b = spans[i]
  const n = b <= 312.7 ? Math.ceil((b - a) / 6.7) : 1
  for (let j = 1; j < n; j++) bays.push(a + ((b - a) * j) / n)
  bays.push(b)
}

export function railSection(a, b) {
  const middle = (a + b) * .5
  const steel = middle > 221.3 && middle < 281.7
  const across = steel ? .274 : .474
  const count = Math.max(1, Math.round((b - a) / 2.047))
  return { steel, across, count, center: across * .52, h: steel ? 1.43 : 1.497, base: steel ? .178 : .422 }
}
