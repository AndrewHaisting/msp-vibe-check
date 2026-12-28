import { gridHeight, overlays } from './geography/ground.js'
import { shore, bed } from './river/shore.js'
import { compact } from './quality.js'
import * as T from 'three'
import { batch, mesh, surface, V, seedRandom } from './model.js'
import cutURL from './assets/cut.webp'

const { clamp } = T.MathUtils

export function slope(parent, map) {
  const geo = new T.BufferGeometry()
  const positions = [],
    colors = [],
    uv = [],
    index = []
  const across = [
    -3, -1, -0.62, -0.22, 0.03, 0.31, 0.64, 0.96, 1.39, 2, 2.53, 3.15, 4.25, 5.4, 7, 9, 11, 13,
  ]
  const rows = across.length
  const step = compact ? 1 : 0.5
  for (let i = 0; i <= 584 / step; i++) {
    const x = i * step - 348
    for (const [j, d] of across.entries()) {
      const z = shore(x) - d
      const h = bed(x, d) - 2.4 * T.MathUtils.smoothstep(d, 7.5, 13)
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
  overlays.push(gridHeight(geo.attributes.position, 584 / step + 1, rows))
  geo.computeVertexNormals()
  const profile = new T.BufferGeometry()
  for (const [key, attr] of Object.entries(geo.attributes)) profile.setAttribute(key, attr)
  const section = [0, 2, 4, 6, 8, 10, 12, 14, rows - 1]
  const faces = []
  const stride = (2 / step) * rows
  for (let i = stride; i < geo.attributes.position.count; i += stride) {
    for (let j = 1; j < section.length; j++) {
      const a = i + section[j - 1], b = i + section[j]
      faces.push(a - stride, a, b, a - stride, b, b - stride)
    }
  }
  geo.userData.mirror = profile.setIndex(faces)
  const earth = surface(0xa6c4d5, { map, vertexColors: true, roughness: 0.97 })
  earth.userData.survey = true
  mesh(parent, geo, earth)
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
  const small = outcrop(0),
    large = compact ? small : outcrop(1)
  if (!compact) large.userData.mirror = small
  small.userData.inspectionRange = 360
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

export function banks(scene, m, texture) {
  const map = m.gravel
  const cut = texture(cutURL)
  cut.wrapS = cut.wrapT = T.RepeatWrapping
  scene.userData.cut = cut
  scene.userData.gravel = map
  slope(scene, map)
  riprap(scene, m, map)
}
