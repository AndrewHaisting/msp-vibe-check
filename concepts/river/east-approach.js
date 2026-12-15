import * as T from 'three'
import { V, batch, mesh, surface } from './model.js'
import { lamps } from './lamps.js'
import island from './island.json'

// The roadway divides between Wilder Street and DeLaSalle Drive. Carry
// the two profiles over the east channel to the far side of Main Street.
// Z, 1st Ave X and Y, East Hennepin X and Y. See SURVEY.md for sources.
const road = [
  [-51.28, 51.51, 10.44, 69.47, 10.44],
  [-59.8, 51.29, 9.98, 69.39, 9.96],
  [-67, 51.22, 9.75, 69.32, 9.72],
  [-82.5, 51, 9.18, 69.2, 9.18],
  [-95.3, 50.84, 8.79, 69.1, 8.81],
  [-108, 50.6, 8.47, 69.84, 8.42],
  [-126.4, 50.27, 8.18, 70.9, 8.09],
  [-145, 49, 8.1, 72.54, 7.95],
  [-163, 46.8, 8.31, 74.12, 8.04],
  [-182, 42.58, 8.81, 75.78, 8.19],
  [-195.5, 39.9, 9.11, 77, 8.28],
  [-208, 35.19, 9.42, 78.19, 8.26],
  [-242, 22.46, 9.71, 81.36, 8.07],
  [-278, 8.99, 9.53, 84.71, 7.84],
  [-320, -6.76, 9.3, 88.64, 7.6],
  [-336, -13.21, 9.13, 90, 7.5],
  [-397, -38.4, 9.05, 95.8, 7.54],
]
const { lerp, clamp } = T.MathUtils
const {
  datum: [x0, z0, step],
  levels,
  wood,
} = island
function ground(x, z) {
  const a = clamp((x - x0) / step, 0, levels[0].length - 1)
  const b = clamp((z0 - z) / step, 0, levels.length - 1)
  const i = Math.min(Math.floor(a), levels[0].length - 2)
  const j = Math.min(Math.floor(b), levels.length - 2)
  const row = (j) => lerp(levels[j][i], levels[j][i + 1], a - i)
  let y = 0.1 * lerp(row(j), row(j + 1), b - j)
  // Keep the surveyed surface beneath the pavement. The top of the
  // retaining wall is distinct from the low West Island Avenue below.
  if (z >= -49 && x >= 35 && x <= 85) y = Math.min(y, 3.74 + 0.302 * (-z - 44))
  if (z >= -195.5 && z <= -51.28) {
    const k = road.findIndex((c) => c[0] < z)
    const f = (z - road[k - 1][0]) / (road[k][0] - road[k - 1][0])
    for (const col of [1, 3]) {
      const lane = lerp(road[k - 1][col], road[k][col], f)
      const h = lerp(road[k - 1][col + 1], road[k][col + 1], f)
      y = Math.min(y, h - 0.235 + Math.max(0, Math.abs(x - lane) - 8.19) * 0.216)
    }
  }
  return y
}

export function interiorTrees(tree) {
  for (const [x, z, top] of wood) {
    const y = ground(x, z)
    tree(V(x, y - 0.26, z), Math.max(3, top - y), 2)
  }
}

function hillside(parent, m) {
  const w = levels[0].length,
    h = levels.length
  const geo = new T.PlaneGeometry((w - 1) * step, (h - 1) * step, w - 1, h - 1)
  const { position: p, uv } = geo.attributes
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = x0 + i * step,
        z = z0 - j * step
      const k = (h - 1 - j) * w + i
      p.setXYZ(k, x, ground(x, z), z)
      uv.setXY(k, x * 0.093, z * 0.093)
    }
  geo.computeVertexNormals()
  mesh(parent, geo, surface(0x85885c, { map: m.stone.map, roughness: 0.93 }))
}

const heads = [
  [58.05, 19.94, -79.4, 60.14, 9.12],
  [62.23, 19.94, -79.4, 60.14, 9.12],
  [78.74, 20.57, -100.3, 81, 7.77],
  [41.78, 20.12, -128, 39.58, 7.8],
  [65.02, 20.08, -124.91, 62.78, 7.85],
  [55.74, 20.4, -139.45, 57.81, 7.9],
  [82.47, 19.79, -146.6, 84.07, 7.61],
  [68.28, 19.91, -170.67, 66.24, 7.97],
  [35.8, 20.68, -181.4, 33.62, 8.47],
]

function asphalt(m, night) {
  const road = surface(0xffffff, {
    map: m.stone.map,
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.83,
  })
  road.onBeforeCompile = (s) => {
    s.uniforms.isDark = night
    s.vertexShader =
      'varying vec2 where;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   where=position.xz;
  `,
      )
    // Include the last median pair to carry the spill across the joint.
    const lamps = [...heads, [57.03, 20.87, -43.79], [63.98, 20.87, -43.79]]
    const spill = lamps
      .map(([x, , z]) => 'pool(vec2(' + x.toFixed(2) + ',' + z.toFixed(2) + '))')
      .join('+')
    s.fragmentShader =
      `
    varying vec2 where;
    uniform float isDark;
    float pool(vec2 lamp){
     vec2 p=(where-lamp)*vec2(.067,.059);
     return exp(-dot(p,p));
    }
  ` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    float area=${spill};
    outgoingLight+=isDark*diffuseColor.rgb*vec3(1.,.51,.201)*(.057+.316*area);
    #include <opaque_fragment>
  `,
      )
  }
  return road
}

function streets(parent, m, parts, night) {
  const pos = [],
    cols = [],
    uv = [],
    idx = []
  // A common transverse cut at each station keeps the bend continuous.
  function ribbon(col, l, r, y0, y1, from, to, tint) {
    const color = new T.Color(tint)
    for (let i = from; i <= to; i++) {
      const k = pos.length / 3
      const x = road[i][col],
        y = road[i][col + 1],
        z = road[i][0]
      for (const [off, dy] of [
        [l, y0],
        [r, y1],
      ]) {
        pos.push(x + off, y + dy, z)
        cols.push(...color.toArray())
        uv.push((x + off) * 0.179, z * 0.179)
      }
      if (i > from) idx.push(k - 2, k - 1, k + 1, k - 2, k + 1, k)
    }
  }
  for (const [col, side] of [
    [1, -1],
    [3, 1],
  ]) {
    ribbon(col, -6.9, 6.9, 0, 0, 0, 16, 0xb2b5b8)
    for (const d of [-1, 1]) {
      const edge = d * 6.9
      const outer = d === side
      const width = outer ? 4.52 : 1.96
      ribbon(col, edge, edge, -0.27, 0.195, 0, 14, 0xc2bba8)
      ribbon(col, edge, edge + width * d, 0.195, 0.195, 0, 14, 0xf4eddd)
      ribbon(col, edge + width * d, edge + width * d, 0.195, -4.62, 0, 10, 0x877f72)
      ribbon(col, edge + width * d, edge + width * d, 0.195, -1.02, 10, 14, 0x8d8882)
      ribbon(col, edge + width * d, edge + width * d, 0.193, 1.02, 10, 14, 0xaca795)
      const margin = outer ? 1.249 : 0.696
      ribbon(
        col,
        edge - margin * d,
        edge - (margin + 0.104) * d,
        0.014,
        0.014,
        0,
        16,
        outer ? 0xfefce4 : 0xf7c77f,
      )
    }
    // Approach barrier returns, lane marks and two low east-channel spans.
    for (let i = 0; i < road.length - 1; i++) {
      const a = road[i],
        b = road[i + 1]
      const point = (d, h, t) => [
        lerp(a[col], b[col], t) + d,
        lerp(a[col + 1], b[col + 1], t) + h,
        lerp(a[0], b[0], t),
      ]
      if (i < 6) {
        const barrier = [6.673, 6.75, 6.79, 7.22, 7.24, 7.33, 7.41]
        parts.beam(
          m.stone,
          point(-side * barrier[i], 0.451, 0),
          point(-side * barrier[i + 1], 0.451, 1),
          0.578,
        )
      }
      if (i < 3 || (i >= 10 && i < 14)) {
        const at = side * 11.29
        for (const h of [0.38, 1.18]) parts.beam(m.rail, point(at, h, 0), point(at, h, 1), 0.098, true)
        const count = Math.ceil((a[0] - b[0]) / 1.25)
        for (let n = 0; n < count; n++)
          parts.beam(m.rail, point(at, 0.19, n / count), point(at, 1.19, n / count), 0.084)
      }
      if (i >= 10 && i < 14) {
        parts.beam(m.stone, point(0, -0.538, 0), point(0, -0.538, 1), 1.061)
        ribbon(col, -8.76, 8.76, -0.964, -0.964, i, i + 1, 0x535659)
        if (i > 10) parts.box(m.stone, a[col], a[col + 1] - 6.5, a[0], 11.7, 11.37, 1.35)
      }
      if (i < 14) {
        const count = Math.max(1, Math.round((a[0] - b[0]) / 9.14))
        for (let n = 0; n < count; n++) {
          const t = (n + 0.44) / count
          for (const lane of [-2.42, 1.2])
            parts.beam(
              m.stone,
              point(lane * side, -0.027, t),
              point(lane * side, -0.027, t + 0.31 / count),
              0.099,
            )
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(parent, geo, asphalt(m, night))
}

// Lamp heads are much easier to pick out in the laser returns than
// narrow poles. Infer the shafts on the pavement side of each head.
function furniture(parts, fixtures, m) {
  const { box, beam } = parts
  const { plate, details, flare } = fixtures
  const poles = surface(0x777c79, { roughness: 0.57, metalness: 0.34 })
  let previousHeel
  for (const [x, y, z, heel, base] of heads) {
    if (heel !== previousHeel) beam(poles, [heel, base - 1.23, z], [heel, y - 0.92, z], 0.224, true)
    previousHeel = heel
    const joint = [lerp(heel, x, 0.46), y - 0.238, z]
    beam(poles, [heel, y - 1.55, z], joint, 0.127, true)
    beam(poles, joint, [x, y - 0.06, z], 0.11, true)
    box(poles, x, y - 0.061, z, 0.894, 0.155, 0.437)
    details.box(plate, x, y - 0.177, z, 0.667, 0.091, 0.329, 0xffc588)
    flare(x, y - 0.206, z, 3.6, 0xffaf6f, 1.85)
  }
  for (const [x, y, z, canopy] of [
    [41.2, 8.7, -106.7, false],
    [84.2, 8.16, -158.8, true],
  ]) {
    beam(poles, [x, y - 0.36, z], [x, y + 2.94, z], 0.09, true)
    box(m.mortar, x, y + 2.564, z, 0.51, 0.731, 0.091, 0xeef4fc)
    box(m.girder, x, y + 2.695, z + 0.044, 0.493, 0.465, 0.017, 0x387ec0)
    box(m.dark, x, y + 0.398, z + 1.33, 0.64, 0.96, 0.64)
    if (canopy) {
      const cx = x - 0.57
      box(m.glass, cx, y + 1.17, z - 2.4, 1.6, 2.52, 4.22)
      box(m.dark, cx, y + 2.51, z - 2.4, 1.822, 0.201, 4.54)
      for (const dz of [-4.5, -2.4, -0.3]) box(poles, cx - 0.8, y + 1.2, z + dz, 0.083, 2.41, 0.078)
    }
  }
}

export function eastApproach(parent, m) {
  const parts = batch(parent)
  const fixtures = lamps(parent)
  const night = { value: 0 }
  hillside(parent, m)
  streets(parent, m, parts, night)
  furniture(parts, fixtures, m)
  parts.finish()
  const lights = fixtures.finish()
  return (isDark) => {
    night.value = Number(isDark)
    lights(isDark)
  }
}
