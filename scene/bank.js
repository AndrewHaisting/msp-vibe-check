import * as T from 'three'
import { first, last } from './parkway/profile.js'
import { nearDetail } from './detail.js'
import plan from './plan.json'
import { east, west } from './reach.js'
import { batch, mesh, surface, V, seedRandom } from './model.js'
import gravelURL from './assets/gravel.webp'

const sections = [
  [-348, 32.7, 1.4, 4, 6, 7, 8, 8, 18],
  [-272, 47.1, 1.4, 3, 6.5, 7.8, 8, 8.4, 21],
  [-209, 42.5, 1.5, 3.8, 6.6, 7, 7.5, 7.9, 20],
  [-180, 41.2, 1.9, 4, 6.5, 7.1, 7.1, 7.4, 23],
  [-144, 36, 2, 4.8, 6.6, 7, 7.2, 7.7, 19],
  [-127, 32.7, 2.4, 5.8, 6.8, 7, 7.4, 7.6, 18.6],
  [-100, 30.7, 1.5, 4, 6.6, 6.7, 7.5, 7.8, 15],
  [-83, 27, 1.8, 5.3, 6.7, 6.6, 7.5, 7.8, 12],
  [-66, 23.4, 2.7, 6.4, 6.4, 6.5, 7.5, 7.4, 13.1],
  [-46, 19.8, 2.6, 6, 6.2, 6.4, 7.4, 7.3, 14.4],
  [-25, 18, 1.9, 4, 6.4, 6.1, 6.1, 6.6, 16.8],
  [-12, 11.6, 2.6, 5.6, 6.2, 5.5, 5.9, 6.6, 18.2],
  [0, 7.9, 2.4, 5.3, 6.4, 4.9, 4.6, 6.8, 15.2],
  [12, 5.6, 2.7, 5.8, 7.3, 4.6, 3.8, 7.1, 16.2],
  [22, 4.8, 2.2, 4.1, 6.1, 5.5, 3.7, 5.9, 16.8],
  [30, 3.1, 2.2, 3.5, 4.3, 4.4, 2.8, 6.1, 15.5],
  [40, 3.4, 1.4, 2.3, 2.3, 2.3, 2.6, 5.6, 12],
  [60, 0.5, 1.1, 1.9, 2.1, 2.4, 2.4, 5.6, 0],
  [81, -1.3, 0.9, 1.9, 2, 2.3, 2.3, 6.8, 13],
  [91, -1.6, 1.3, 2.4, 2.3, 2.4, 2.2, 6.6, 16],
  [101, -2.1, 0.8, 2.1, 2.7, 2.6, 2.2, 3.5, 23],
  [117, -3.8, 0.5, 1.9, 2.7, 2.7, 2.5, 3.3, 19.9],
  [135, -12.3, 1.2, 2.5, 2.6, 2.9, 3.1, 3.6, 12],
  [158, -28.9, 0.6, 2.1, 2.5, 3.3, 4.1, 4.6, 20.4],
  [184, -41, 0.7, 1.9, 2.1, 2.8, 3.1, 3.1, 21],
  [220, -64.8, 1.1, 2.3, 2.8, 3.1, 3.4, 4.1, 17],
  [236, -74.5, 1.1, 2.3, 2.8, 3.1, 3.4, 4.1, 20],
]
const offsets = [0, 2, 7, 13, 22, 33, 52]
const { clamp, lerp } = T.MathUtils
function profile(x, column) {
  let j = 1
  while (j < sections.length - 1 && x > sections[j][0]) j++
  const a = sections[j - 1],
    b = sections[j]
  return lerp(a[column], b[column], clamp((x - a[0]) / (b[0] - a[0]), 0, 1))
}

export const canopy = (x) => profile(x, 8)
const landing = (x) => T.MathUtils.smoothstep(x, 33, 37.5) * (1 - T.MathUtils.smoothstep(x, 84.5, 89))
export const shore = (x) =>
  lerp(
    profile(x, 1) +
      0.32 * Math.sin(0.92 * x) +
      0.23 * Math.sin(1.47 * x + 1.4) +
      0.6 * Math.sin(0.21 * x - 0.27),
    0.95 - 0.103 * (x - 60.73),
    landing(x),
  )
export function bed(x, d) {
  if (d < 0) return d * 0.68
  let i = 1
  while (i < offsets.length - 1 && d > offsets[i]) i++
  const t = clamp((d - offsets[i - 1]) / (offsets[i] - offsets[i - 1]), 0, 1)
  const cross = lerp(i === 1 ? 0 : profile(x, i), profile(x, i + 1), t)
  const bump =
    0.12 * Math.sin(0.91 * x + 0.7 * d) +
    0.111 * Math.sin(1.32 * x - 1.8 * d) +
    0.055 * Math.sin(x * 5.12 + d)
  const ground = cross + bump * Math.min(1, d * 1.35)
  const extent = landing(x)
  if (!extent) return ground
  const inland = d - shore(x)
  const front = d < 6.55 ? d * 0.285 : 1.87 + clamp(inland - 5, 0, 19) * 0.024
  const rear = 2.32 + clamp(inland - 38.5, 0, 10) * 0.298 + clamp(inland - 51, 0, 14) * 0.293
  const ramp = inland < 37 ? front : rear - 1.51 * T.MathUtils.smoothstep(inland, 65, 76)
  return lerp(ground, ramp, extent * (1 - T.MathUtils.smoothstep(inland, 66, 89)))
}

function foundation(parent, outline, material, depth) {
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
  const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  mesh(parent, geo, material, 0, -2.1, 0).rotation.x = -Math.PI / 2
}

function slope(parent, map) {
  const geo = new T.BufferGeometry()
  const positions = [],
    colors = [],
    uv = [],
    index = []
  const across = [
    -3, -1, -0.62, -0.22, 0.03, 0.31, 0.64, 0.96, 1.39, 2, 2.53, 3.15, 4.25, 5.4, 7, 9, 11, 13, 16, 22,
    29, 33, 36, 38, 39, 41, 43, 45, 48, 51, 52, 55, 61, 66, 75, 96,
  ]
  const rows = across.length
  for (let i = 0; i <= 1168; i++) {
    const x = i * 0.5 - 348
    for (const [j, d] of across.entries()) {
      const z = shore(x) - d
      const h = bed(x, d)
      positions.push(x, h, z)
      const wet = T.MathUtils.smoothstep(h, 0, 0.8),
        field = T.MathUtils.smoothstep(d, 2, 8)
      const shade = 0.74 + 0.21 * Math.sin(x * 0.33 + h) + 0.08 * Math.sin(z * 3.2 - x * 2)
      const tone = new T.Color(0x5e5049)
        .lerp(new T.Color(0xe4dcca), wet)
        .lerp(new T.Color(0x819456), field)
        .multiplyScalar(shade)
      colors.push(...tone.toArray())
      uv.push((x + 0.17 * z) * 0.33, (d + h * 0.61) * 0.38)
      if (i && j) {
        const k = i * rows + j
        index.push(k - rows - 1, k - 1, k, k - rows - 1, k, k - rows)
      }
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  // With the island on the horizon, reuse the vertex buffers and draw
  // every fourth station. Retain more rows at the waterline.
  const coarse = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(geo.attributes)) coarse.setAttribute(name, attr)
  const faces = []
  const cuts = [0, 2, 4, 6, 9, 14, 18, 22, 24, 25, 27, 29, 31, 34, rows - 1]
  for (let i = 4; i <= 1168; i += 4) {
    for (let j = 1; j < cuts.length; j++) {
      const a = i * rows + cuts[j - 1], b = i * rows + cuts[j]
      const span = 4 * rows
      faces.push(a - span, a, b, a - span, b, b - span)
    }
  }
  coarse.setIndex(faces)
  nearDetail(geo, 94, coarse)
  const bank = mesh(parent, geo, surface(0xa6c4d5, { map, vertexColors: true, roughness: 0.97 }))
  bank.userData.skipReflection = true
}

function outcrop(roughness) {
  const geometry = new T.IcosahedronGeometry(1, roughness)
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const v = 0.9 + 0.12 * Math.sin(x * 17 + y * 6 - z * 7) + 0.14 * Math.cos(z * 9 + y * 3 + x * 6)
    p.setXYZ(i, v * x + y * 0.32, v * clamp(y, -0.74, 0.78), v * z + x * 0.19)
  }
  geometry.computeVertexNormals()
  return geometry
}

function riprap(parent, m, map) {
  const random = seedRandom(9211)
  const { place, beam, finish } = batch(parent)
  const small = nearDetail(outcrop(0), 115, null, 80, 'x'),
    large = nearDetail(outcrop(1), 57, small, 80, 'x')
  const stone = surface(0xfff5e9, { roughness: 0.93, map })
  const palette = [0x847e74, 0x846956, 0x535551, 0x817b74, 0x41433e, 0x545850, 0x898581]
  stone.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      vMapUv=vec2(p.x+p.z*.35,p.z-p.y*.8)*.34;
    `,
    )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
      diffuseColor.rgb*=.38+texture2D(map,vMapUv).rrr*2.72;
    `,
    )
  }
  for (let i = 0; i < 4; i++) {
    for (let x = -297; x < 207; x += 0.23 + random() * (i === 0 ? 0.44 : 1.13)) {
      const patch = Math.sin(x * 0.56) + Math.sin(x * 0.18 + 0.9)
      if (i > 0 && random() > 0.53 + patch * 0.29) continue
      const d = -0.72 + random() * (1.84 + i * 0.94)
      const tide = d < 0.15 ? 0.39 : d < 0.46 ? 0.72 : 1
      const tint = new T.Color(palette[Math.floor(random() * palette.length)]).multiplyScalar(tide)
      const r = (0.085 + random() ** 1.72 * 0.43) * (0.7 + 0.13 * patch)
      const q = new T.Quaternion().setFromEuler(
        new T.Euler(0.58 * (random() - 0.5), random() * 6.28, 0.64 * (random() - 0.5)),
      )
      const p = V(x, bed(x, d) + 0.11 * r, shore(x) - d)
      place(r > 0.2 ? large : small, stone, p, V(r * (1.26 + random()), r, r * 1.38), q, tint)
    }
  }
  const rubble = seedRandom(77914)
  for (const pass of [0, 1]) {
    for (let x = 34.6; x < 86; x += 0.145 + rubble() * 0.29) {
      if (pass && Math.sin(x * 0.77) + 2 * rubble() < 0.61) continue
      const d = -0.42 + rubble() * 0.75 + pass * 0.55
      const a = 0.059 + rubble() ** 1.27 * (pass ? 0.37 : 0.289)
      const tint = new T.Color(palette[Math.floor(rubble() * palette.length)]).multiplyScalar(
        0.36 + 0.68 * rubble(),
      )
      const q = new T.Quaternion().setFromEuler(
        new T.Euler(rubble() * 0.45, 6.28 * rubble(), 0.66 * (rubble() - 0.5)),
      )
      const y = Math.max(-a * 0.14, bed(x, d) + a * 0.176)
      place(
        a > 0.162 ? large : small,
        stone,
        V(x, y, shore(x) - d),
        V(a * (0.98 + rubble()), a * 0.913, a * 1.33),
        q,
        tint,
      )
    }
  }
  for (let i = 0; i < 65; i++) {
    const x = random() * 263 - 111
    if (x > 34 && x < 83) continue
    const z = shore(x) - 0.15
    const sign = random() > 0.5 ? 1 : -1
    const width = 0.09 + random() * 0.13
    const length = 1.6 + random() * 3.16
    const start = [x, bed(x, 0.61) + 0.1, z - 0.46],
      mid = [x + sign * length * 0.45, 0.38, z + 0.39],
      end = [x + sign * length, 0.13, z + 0.88]
    beam(m.rust, start, mid, width, true)
    beam(m.rust, mid, end, width * 0.8, true)
    beam(m.rust, mid, [mid[0] + 0.43 * sign, 0.63, z + 1.03], width * 0.48, true)
  }
  finish()
}

export async function banks(scene, m) {
  const map = await new T.TextureLoader().loadAsync(gravelURL)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const earth = surface(0x373526)
  const island = plan.island.map(([x, z]) => [
    x,
    z > -75 && x >= -348 && x <= 236 ? Math.min(shore(x) - 12, z) : z,
  ])
  foundation(scene, island, earth, 3.51)
  // The downtown section is a graded surface down to the water.
  foundation(scene, [
    ...west.filter(([x]) => x <= first), [first, 327], [last, 327],
    ...west.filter(([x]) => x >= last), [1240, 790], [-1450, 790],
  ], earth, 5.2)
  foundation(scene, [...east, [1250, -1580], [-1450, -1580]], earth, 8.2)
  slope(scene, map)
  riprap(scene, m, map)
}
