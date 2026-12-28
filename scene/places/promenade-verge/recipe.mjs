import * as T from 'three'
import { definePlace } from '../define.mjs'
import { fixtures } from '../../library/fixtures.mjs'
import { seedRandom } from '../../library/random.js'
import { basins } from '../../geography/basins.js'
import { paths } from '../../geography/parkway-paths.js'
import { inlandZ, trailWest, landY, wallStart, wallEnd } from '../../geography/parkway.js'

const V = (x, y, z) => new T.Vector3(x, y, z)
const { cos, sin, PI } = Math
const { clamp, lerp } = T.MathUtils

function tuft(random) {
  const vertices = [], colors = [], normals = []
  for (let j = 0; j < 21; j++) {
    const angle = j * 2.4
    const radius = random() * .073
    const x = radius * cos(angle), z = radius * sin(angle)
    const s = random() * 2 * PI, w = .003 + .0025 * random()
    const dx = cos(s) * w, dz = sin(s) * w
    const h = .033 + .043 * random()
    const reach = .012 + random() * .041
    const tip = random() * 5 + angle
    vertices.push(x - dx, -.009, z - dz, x + dx, -.009, z + dz,
      x + reach * cos(tip), h, z + reach * sin(tip))
    const tone = .69 + random() * .66
    for (const t of [.41, .59, 1.36]) {
      colors.push(t * tone, t * tone, .85 * t * tone)
      normals.push(.31 * sin(s), .951, -.31 * cos(s))
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  return geometry
}

function litter() {
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute([
    -.48, 0, .14, -.31, .37, -.24, .52, 0, -.18, .46, .14, .24, -.032, 1, -.05,
  ], 3))
  shape.setAttribute('color', new T.Float32BufferAttribute([
    .46, .46, .46, .81, .81, .77, .66, .66, .66, .76, .76, .73, 1, 1, 1,
  ], 3))
  shape.setIndex([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0])
  shape.computeVertexNormals()
  return shape
}

function vigorAt(x) {
  return .5 + .23 * sin(x * .73) + .27 * sin(x * 1.48)
}

function planted(x, z, crossings) {
  for (const { ax, az, dx, dz, radius } of crossings) {
    if (x < ax - radius || x > ax + dx + radius) continue
    const u = x - ax, v = z - az
    const t = clamp((u * dx + v * dz) / (dx * dx + dz * dz), 0, 1)
    if ((u - dx * t) ** 2 + (v - dz * t) ** 2 < radius * radius) return false
  }
  return true
}

function verge(context) {
  const crossings = paths().park
  const parts = fixtures(context, {
    surface: 'sward', cast: false, shader: 'scene/library/sward.js', texture: 'Meadow and mulch',
  })
  const random = seedRandom(7081)
  const clump = tuft(random), chip = litter()
  const up = V(0, 1, 0)
  const matrix = (x, y, z, scale) => new T.Matrix4().compose(V(x, y, z),
    new T.Quaternion().setFromAxisAngle(up, random() * 2 * PI), scale)

  for (let a = 9; a < 511; a += 19) {
    const patch = { range: 17, section: a }
    const stems = basins.filter(tree => tree.x > a - 2 && tree.x < a + 21)
    for (let i = 0; i < 19 * 94; i++) {
      const x = a + 19 * random()
      const seat = x > wallStart && x < wallEnd
      const start = inlandZ(x), end = trailWest(x)
      const left = seat ? 1.94 : .043
      const spread = random()
      const d = left + spread ** 2 * (1.11 + .83 * vigorAt(x))
      const z = start + d
      if (z > end - .055 || !planted(x, z, crossings)) continue
      const vigor = .53 + .19 * sin(x * 1.79 + d) + .19 * sin(x * 4.5 + d * 6)
      const cover = clamp((Math.abs(x - 61) - 16) / 7, .045, 1)
      if (random() > (.44 + .77 * vigor) * cover) continue
      let bare = false
      for (const stem of stems) {
        if ((x - stem.x) ** 2 + (z - stem.z) ** 2 < (.76 * stem.width) ** 2) bare = true
      }
      if (bare) continue
      const y = landY(x, z)
      const grow = lerp(.53, 1.54, vigor) * (1 - .66 * spread ** 3)
      const size = (.33 + random() * .87) * grow
      const dry = random() < .037 || (d < .09 && random() < .23)
      const tint = new T.Color(dry ? 0xa39a54 : random() < .59 ? 0x769036 : 0x627d2e)
        .multiplyScalar(.68 + random() * .51)
      parts.transform(clump, patch, matrix(x, y, z, V(.94, size, .94)), tint)
    }
    for (let i = 0; i < 19 * (a > 65 && a < wallEnd ? 185 : 18); i++) {
      const x = a + 19 * random()
      const seat = x > wallStart + .17 && x < wallEnd - .17
      if (!seat && random() > (a > 65 && a < wallEnd ? .029 : .29)) continue
      const d = seat ? .518 + 1.49 * random() : .41 * random() ** 2
      const z = inlandZ(x) + d
      if (z > trailWest(x) || !planted(x, z, crossings)) continue
      const y = landY(x, z)
      const tone = random()
      const tint = new T.Color(tone < .31 ? 0xc29d76 : tone < .58 ? 0x76593d : 0xae895c)
        .multiplyScalar(.55 + random() * 1.18)
      const l = .018 + .051 * random()
      parts.transform(chip, patch, matrix(x, y - .002, z, V(l, .006 + random() * .01, .014 + .51 * l)), tint)
    }
  }
}

export const site = definePlace({
  id: 'promenade-verge', origin: [256, 128], floor: 2.5,
}, { foliage: verge })
