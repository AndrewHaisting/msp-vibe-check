// OSM ways 39943955, 163772545 and 1388389017. The horseshoe
// encloses TWO pools. The upper roll connects the arms of the dam,
// leaving the lock approach and the north side of the island high.
import { MathUtils, ShapeUtils, Vector2 } from 'three'

const first = -2.08,
  second = -3.9,
  tail = -15.93
const a = [324.3, 0, -31.4],
  b = [340.5, 0, -3.6],
  c = [433.7, 0, -18.3],
  d = [486.9, 0, -27.5],
  e = [637.4, 0, -91.9],
  f = [503.4, 0, -226.7],
  g = [392.8, 0, -120.3]
const A = [329.4, first, -31],
  B = [342.6, first, -8.2],
  C = [428.9, first, -21.9],
  G = [392.1, first, -113.7]
const CC = [435.4, second, -26.2],
  D = [485, second, -34.9],
  F = [506.6, second, -219.8],
  GG = [401, second, -118.8]
const gate = (u, t, y) => [611.4 + 0.849 * u + 0.529 * t, y, -153.7 - 0.529 * u + 0.849 * t]
const E = gate(-12, 64, second)
export const wall = [d, e]
export const rolls = [
  [a, b, 0, first, 4.3],
  [b, c, 0, first, 4.3],
  [g, a, 0, first, 3.8],
  [G, C, first, second, 4.6],
  [c, d, 0, second, 7.2],
  [f, g, 0, second, 7.2],
]

// The very same triangulation drives water, shore heights and camera
// limits. Faces use one winding even at the ends of skewed drop lines.
export const upperFaces = []
function face(p, q, r) {
  const cross = (q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0])
  if (Math.abs(cross) > 1e-8) upperFaces.push(cross < 0 ? [p, q, r] : [p, r, q])
}
function fill(...ps) {
  const outline = ps.map(([x, , z]) => new Vector2(x, z))
  for (const [i, j, k] of ShapeUtils.triangulateShape(outline, [])) face(ps[i], ps[j], ps[k])
}
function strip(l, r, edge) {
  for (let i = 1; i < l.length; i++) {
    face(l[i - 1], r[i - 1], r[i])
    if (i === l.length - 1 && edge) {
      for (let j = 1; j < edge.length; j++) face(l[i - 1], edge[j - 1], edge[j])
    } else face(l[i - 1], r[i], l[i])
  }
}
function slope(p, q, i) {
  const u = i / 6
  return p.map((h, k) => MathUtils.lerp(h, q[k], k === 1 ? MathUtils.smoothstep(u, 0, 1) : u))
}
function ribbon(l, r) {
  let prev = l
  for (let i = 1; i <= 6; i++) {
    const next = l.map((p, j) => slope(p, r[j], i))
    strip(prev, next)
    prev = next
  }
}
ribbon([g, a, b, c], [G, A, B, C])
fill(G, A, B, C)
ribbon([G, C], [GG, CC])
ribbon([c, d], [CC, D])
ribbon([f, g], [F, GG])
// Complete the small wedges where slopes meet. Match every vertex of
// the curved boundaries rather than covering cracks with extra surfaces.
function fan(p, l, r) {
  const outline = []
  for (let j = 0; j < l.length - 1; j++)
    for (let i = 0; i < 6; i++) {
      outline.push(slope(l[j], l[j + 1], i))
    }
  outline.push(l.at(-1))
  for (let j = 1; j < outline.length; j++) face(p, outline[j - 1], outline[j])
  if (r) face(p, l.at(-1), r)
}
fan([394.9, -2.28, -117.6], [g, G, GG, g])
fan([432.8, -2.18, -22.2], [c, C, CC, c])
fan(e, [d, D], E)
const apron = [-2, 3, 8, 15, 20, 26, 32, 36].map((u) => {
  const q = MathUtils.smoothstep(u, -2, 36)
  return [-70, -65, 65, 70].map((t) => gate(u, t, MathUtils.lerp(Math.abs(t) > 65 ? 0 : second, tail, q)))
})
for (let j = 1; j < apron.length; j++) strip(apron[j - 1], apron[j])
const [north, lab, lock, south] = apron[0],
  out = apron.at(-1)
fill(GG, CC, D, E, lock, lab, F)
fan(north, [f, F], lab)
fill(e, E, lock, south)

// Across the island the side channel feeds a small, slightly lower
// forebay. Hide the transitions to the tail under the powerhouse and
// the east end of the laboratory. The lock has its own flat overlay.
const east = [
  [615, 0, -5100],
  [620, 0, -555],
  [625, 0, -467],
  [643, 0, -404],
  [664, 0, -345],
  [594, 0, -281],
  north,
]
const forebay = [
  [627, -2.2, -5100],
  [639, -2.2, -561],
  [643, -2.2, -466],
  [661, -2.2, -411],
  [679, -2.2, -342],
  [601, -2.2, -272],
  apron[1][0],
]
const mill = [
  [654, -2.2, -5100],
  [672, -2.2, -559],
  [716, -2.2, -456],
  [738, -2.2, -424],
  [744, -2.2, -379],
  [674, -2.2, -328],
  apron[4][0],
]
const channel = [
  [667, tail, -5100],
  [697, tail, -568],
  [735, tail, -469],
  [755, tail, -421],
  [760, tail, -379],
  [696, tail, -320],
  out[0],
]
const approach = [south, [681, 0, -75], [710, 0, -52], [786, 0, -10], [786, 0, 2100]]
const quay = [out[3], [701, tail, -89], [743, tail, -78], [803, tail, -19], [803, tail, 2100]]
strip(east, forebay)
strip(
  forebay,
  mill,
  apron.slice(1, 5).map((p) => p[0]),
)
strip(
  mill,
  channel,
  apron.slice(4).map((p) => p[0]),
)
strip(
  [...approach].reverse(),
  [...quay].reverse(),
  apron.map((p) => p[3]),
)
fill([169, 0, -5100], ...east, f, g, a, b, c, d, e, ...approach, [169, 0, 2100])
const basin = [739, tail, -214]
for (let i = 1; i < out.length; i++) face(basin, out[i - 1], out[i])
fill([900, tail, -5100], ...channel, basin, ...quay, [900, tail, 2100])

const faces = upperFaces.map(([p, q, r]) => {
  const [x, y, z] = p,
    u = q[0] - x,
    v = q[2] - z,
    a = r[0] - x,
    b = r[2] - z,
    d = 1 / (u * b - v * a)
  return [x, z, y, b * d, -a * d, -v * d, u * d, q[1] - y, r[1] - y]
})
export function upperLevel(x, z) {
  if (x < 324) return 0
  if (x > 805) return tail
  for (let i = 0; i < faces.length; i++) {
    const p = faces[i],
      dx = x - p[0],
      dz = z - p[1]
    const a = p[3] * dx + p[4] * dz
    if (a < -1e-8 || a > 1.00000001) continue
    const b = p[5] * dx + p[6] * dz
    if (b >= -1e-8 && a + b <= 1.00000001) return p[2] + p[7] * a + p[8] * b
  }
  return x > 610 ? tail : 0
}
