import * as T from 'three'
import { V, batch, seedRandom, surface } from '../model.js'
import { nearDetail } from '../detail.js'
import { trailWest, landY } from './profile.js'
import { paving } from './pavement.js'
import { strips } from './strips.js'

// 3DEP sections through the median and at the south edge of the deck.
// Repeat a station at a step in the wall. The two spans hide the returns
// in between. Continue the visible lines under those parts of the deck.
const rim = [
  [49.48, 184.8, 186.6], [52.1, 184.8, 187.22],
  [58.65, 184.8, 187.22], [58.65, 184.8, 188.12],
  [62.08, 184.8, 188.12], [62.08, 182.14, 188.12],
  [63.46, 182.14, 188.12], [63.46, 182.14, 187.2],
  [68.55, 182.14, 187.2], [68.55, 183.98, 187.2],
  [71.9, 183.98, 187.2], [71.9, 183.98, 188.9],
  [76.3, 183.98, 188.9], [78.74, 183.98, 187.71],
  [80.76, 183.98, 186.86], [81.77, 183.98, 186.2],
]
const bottom = 1.29

export function dig() {
  const cuts = []
  for (let i = 1; i < rim.length; i++) {
    const [a, z] = rim[i - 1], [b, , end] = rim[i]
    if (b === a) continue
    const slope = (end - rim[i - 1][2]) / (b - a)
    cuts.push({
      x0: a, x1: b, z0: z, z1: Math.max(end, rim[i - 1][2]),
      planes: [p => p[0] - a, p => b - p[0], p => p[2] - z, p => end + (p[0] - b) * slope - p[2]],
    })
  }
  return cuts
}

const blocks = `
  vec2 scale=vec2(.69,.245);
  vec2 q=p/scale+.024*(grit-.23);
  q.x+=.47*floor(q.y);
  float stone=rand2(floor(q));
  float gap=max(groove(seam(q.x)*scale.x,.009,aa.x),groove(seam(q.y)*scale.y,.008,aa.y));
  float grain=texture2D(gravelMap,p*.51).g;
  vec3 rock=mix(vec3(.206,.135,.084),vec3(.461,.314,.191),stone);
  float wet=smoothstep(.01,.48,p.y+.28*grain);
  diffuseColor.rgb*=rock*relief*clamp(.63+5.7*grain,.57,1.46)*(1.-.7*gap)*(.34+.66*wet);
`

const fill = `
  float grain=texture2D(gravelMap,p*.48).g;
  vec3 rock=vec3(.273,.211,.173)*(.33+grain*8.41);
  diffuseColor.rgb*=rock*relief*(1.-.87*exp(-max(0.,edge)*2.65));
`

// The slope between the display and the shared trail is armoured
// with loose stones. Sink the lowest vertices into the matching gravel.
function rubble(parent, random) {
  const parts = batch(parent)
  const rock = nearDetail(new T.IcosahedronGeometry(1, 0), 42, null, 16, 'x')
  const mat = surface(0xffffff)
  for (let i = 0; i < 4100; i++) {
    const x = 38.6 + random() * 45
    const z = trailWest(x) - .08 - 2.24 * random()
    const s = .046 + random() ** 2 * .116
    const color = new T.Color(random() > .62 ? 0xb49370 : 0xa78b78)
      .multiplyScalar(.58 + random() * .78)
    const turn = new T.Quaternion().setFromEuler(new T.Euler(random(), random() * 6, random()))
    parts.place(rock, mat, V(x, landY(x, z) + s * .14, z), V(s * 1.23, s, s * .86), turn, color)
  }
  parts.finish(() => false)
}

export function footings(parent, m, floor) {
  const random = seedRandom(1855)
  const prepare = paint => strips(parent, floor(paving(m.stone.map, paint, 0xffffff, { gravelMap: m.gravel })))
  const block = prepare(blocks), gravel = prepare(fill)
  const parts = batch(parent)
  const guards = []
  const metal = surface(0x182d38, { roughness: .46, metalness: .41 })
  const design = surface(0x8d9296)
  function wall(a, b, top = 2.79) {
    const [x, z] = a, [bx, bz] = b
    const span = Math.hypot(bx - x, bz - z)
    if (!span) return
    const row = (x, z, s) => [[x, bottom - .036, z, s, 0], [x, top, z, s, top - bottom]]
    // Each wall faces the hollow.
    block.add([row(bx, bz, span), row(x, z, 0)])
    parts.box(m.stone, (x + bx) * .5, top - .036, (z + bz) * .5,
      span + .129, .146, .281, 0xbda690, Math.atan2(z - bz, bx - x))
  }
  function cross([x, a, b]) {
    const point = (z, d) => [x, bottom, z, x, z, d, b - a - d]
    return [point(a, 0), point(.5 * (a + b), .5 * (b - a)), point(b, b - a)]
  }
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1], b = rim[i]
    if (a[0] !== b[0]) gravel.add([cross(a), cross(b)])
  }
  const boundary = rim.map(([x, z]) => [x, z]).concat(rim.map(([x, , z]) => [x, z]).reverse())
  for (let i = 0; i < boundary.length; i++) wall(boundary[i], boundary[(i + 1) % boundary.length])
  // Fragments of the older abutments project into the excavation.
  // Vary the exposed courses and leave rubble on the ledges.
  const rough = nearDetail(new T.DodecahedronGeometry(1), 25)
  const rock = surface(0xffffff)
  for (const [x, z, w, h, flip] of [[51.8, 186.72, 4.43, .88, -1],
    [62.5, 182.47, 4.51, 1.2, 1], [68.81, 186.81, 2.83, .94, -1],
    [72.14, 184.35, 5.77, 1.24, 1], [76.3, 188.43, 3.43, .63, -1]]) {
    for (let j = 0; j < 4; j++) {
      let l = 0
      while (l < w) {
        const depth = (.37 + random() * .18) * (1 - j * .06)
        const length = Math.min(.36 + .49 * random(), w - l)
        parts.box(m.stone, x + l + length * .5, bottom + h * (j + .51) * .25,
          z + flip * depth * .25, length, h * .245, depth + .26,
          random() < .31 ? 0xb39a7b : 0x947760, (random() - .5) * .081)
        l += length
      }
    }
    for (let i = 0; i < w * 18; i++) {
      const s = random() * .13 + .051
      const high = random() > .42
      const y = bottom + (high ? h : s * .21)
      parts.place(rough, rock, V(x + random() * w, y, z + flip * (high ? .4 * random() : .64)),
        V(1.29 * s, s * .75, s), new T.Quaternion().setFromEuler(new T.Euler(random(), random() * 6, random())),
        random() > .64 ? 0xa78a67 : 0x967b63)
    }
  }
  block.finish()
  gravel.finish()

  function rail(points, base = 2.818) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i]
      guards.push([V(a[0], base, a[1]), V(b[0], base, b[1])])
    }
  }
  rail([[60.51, 184.78], [60.51, 183.34], [56.1, 183.34], [56.1, 184.67], [52.1, 184.67],
    [49.39, 184.67], [49.39, 186.75], [52.1, 187.34], [58.6, 187.34], [58.6, 188.24], [60.51, 188.24]])
  rail([[62.03, 188.24], [63.53, 188.24], [63.53, 187.32], [67.08, 187.32]])
  rail([[67.08, 182.04], [67.08, 181.45], [62.03, 181.45], [62.03, 184.78]])
  rail([[68.55, 187.32], [71.81, 187.32], [71.81, 189.53], [75.14, 189.8], [78.15, 189.57],
    [80.15, 188.68], [81.85, 187.65], [82.72, 186.52], [82.72, 183.66],
    [79.66, 183.77], [74.25, 183.88], [68.55, 183.88], [68.55, 182.04]])
  function crossing(x, width, a, b) {
    parts.box(metal, x, 2.718, (a + b) / 2, width, .179, b - a + .14)
    for (const side of [-1, 1]) {
      const l = x + side * (width * .5 - .06)
      parts.box(metal, l, 2.821, (a + b) / 2, .098, .089, b - a + .04)
      for (const z of [a, b]) {
        parts.beam(metal, [l, 2.71, z], [l, 4.016, z], .119, true)
        parts.sphere(design, l, 4.022, z, .118)
        parts.beam(design, [l, 3.829, z], [l, 3.884, z], .132, true)
      }
      parts.beam(metal, [l, 3.87, a], [l, 3.87, b], .06, true)
      const count = Math.round((b - a) / .34)
      for (let i = 0; i < count; i++) {
        const at = u => [l, (u % 2 ? 3.87 : 2.83), a + u / count * (b - a)]
        parts.beam(metal, at(i), at(i + 1), .024, true)
      }
    }
  }
  crossing(61.27, 1.52, 184.78, 188.24)
  crossing(67.815, 1.47, 182.04, 187.32)
  parts.finish(() => false)
  rubble(parent, random)
  return guards
}
