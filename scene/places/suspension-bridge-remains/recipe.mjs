import { definePlace } from '../define.mjs'
import { guardRails } from '../../library/quay-rail.mjs'
import { rim, bottom } from '../../geography/bridge-pit.js'
import * as T from 'three'
import { seedRandom } from '../../library/random.js'
import { fixtures } from '../../library/fixtures.mjs'
import { pavingStrips } from '../../library/strips.mjs'
import { landY, trailWest } from '../../geography/parkway.js'

const V = (x, y, z) => new T.Vector3(x, y, z)

const finish = {
  shader: 'scene/library/anchors.js', texture: 'scene/assets/rusty_metal_02_diff.webp',
}
const stone = {
  surface: 'anchorStone', shader: 'scene/model.js', texture: 'scene/assets/concrete_wall_007_diff.webp',
}

function rubble(parts, random) {
  const rock = new T.IcosahedronGeometry(1, 0)
  const mat = { surface: 'pitRock', range: 42, cast: false, texture: 'Creek rubble' }
  const strips = new Map()
  for (let i = 0; i < 4100; i++) {
    const x = 38.6 + random() * 45
    const z = trailWest(x) - .08 - 2.24 * random()
    const s = .046 + random() ** 2 * .116
    const color = new T.Color(random() > .62 ? 0xb49370 : 0xa78b78)
      .multiplyScalar(.58 + random() * .78)
    const turn = new T.Quaternion().setFromEuler(new T.Euler(random(), random() * 6, random()))
    const section = Math.floor(x / 16)
    if (!strips.has(section)) strips.set(section, { ...mat, section })
    parts.place(rock, strips.get(section), V(x, landY(x, z) + s * .14, z),
      V(s * 1.23, s, s * .86), turn, color)
  }
}

function footings(context) {
  const random = seedRandom(1855)
  const prepare = name => pavingStrips(context, name, { shader: finish.shader, texture: 'scene/assets/gravel.webp' })
  const block = prepare('pitBlock'), gravel = prepare('pitFill')
  const parts = fixtures(context, { shader: finish.shader, texture: 'Solid metal' })
  const guards = []
  const metal = 'pitSteel'
  const design = 'pitTrim'
  function wall(a, b, top = 2.79) {
    const [x, z] = a, [bx, bz] = b
    const span = Math.hypot(bx - x, bz - z)
    if (!span) return
    const row = (x, z, s) => [[x, bottom - .036, z, s, 0], [x, top, z, s, top - bottom]]
    block.add([row(bx, bz, span), row(x, z, 0)])
    parts.box(stone, (x + bx) * .5, top - .036, (z + bz) * .5,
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
  const rough = new T.DodecahedronGeometry(1)
  const rock = { surface: 'pitRock', range: 25, cast: false, texture: 'Loose limestone' }
  for (const [x, z, w, h, flip] of [[51.8, 186.72, 4.43, .88, -1],
    [62.5, 182.47, 4.51, 1.2, 1], [68.81, 186.81, 2.83, .94, -1],
    [72.14, 184.35, 5.77, 1.24, 1], [76.3, 188.43, 3.43, .63, -1]]) {
    for (let j = 0; j < 4; j++) {
      let l = 0
      while (l < w) {
        const depth = (.37 + random() * .18) * (1 - j * .06)
        const length = Math.min(.36 + .49 * random(), w - l)
        parts.box(stone, x + l + length * .5, bottom + h * (j + .51) * .25,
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
  rubble(parts, random)
  guardRails(context, guards)
}

function plinths(context) {
  const top = pavingStrips(context, 'etchedSlabs', { shader: finish.shader, texture: 'Suspension bridge engravings' })
  const at = (x, z) => [x, landY(x, z) + .024, z, x - 62.02, z - 181.42]
  function pad(x1, z1, x2, z2) {
    const nx = Math.ceil(x2 - x1), nz = Math.ceil((z2 - z1) * 2)
    const row = i => Array.from({ length: nz + 1 }, (_, j) =>
      at(T.MathUtils.lerp(x1, x2, i / nx), T.MathUtils.lerp(z1, z2, j / nz)))
    const grid = Array.from({ length: nx + 1 }, (_, i) => row(i))
    top.add(grid)
    function side(edge) {
      top.add(edge.map(p => [p, [p[0], p[1] - .08, p[2], p[3], p[4] - .08]]))
    }
    side(grid[0])
    side(grid.at(-1).slice().reverse())
    side(grid.map(a => a[0]).reverse())
    side(grid.map(a => a.at(-1)))
  }
  pad(56.04, 178.38, 68.76, 181.42)
  pad(56.04, 181.42, 62.03, 183.38)
  pad(60.47, 183.38, 62.03, 184.78)
  pad(67.06, 181.42, 68.58, 182.05)
  pad(50.12, 188.19, 68.86, 190.54)
  pad(50.12, 187.34, 58.6, 188.19)
  pad(60.48, 188.12, 62.04, 188.19)
  pad(63.51, 187.28, 68.86, 188.19)
  pad(52.55, 190.54, 55.15, 193.16)
  pad(62.94, 190.54, 65.54, 193.16)
  top.finish()
  const setts = fixtures(context)
  const random = seedRandom(1881)
  for (const [cx, start, stop] of [[62.18, 175.79, 178.38], [82.86, 171.62, 181.96]]) {
    const count = Math.round((stop - start) / .255)
    const step = (stop - start) / count
    for (let i = 0; i < count; i++) {
      const z = start + (i + .5) * step
      for (let j = 0; j < 4; j++) {
        const x = cx + .362 * (j - 1.5)
        setts.box(stone, x, landY(x, z) - .028, z, .356, .094, step - .006,
          random() > .51 ? 0xfff2d9 : 0xefebdf)
      }
    }
  }
}

function web() {
  const shape = new T.Shape()
  shape.moveTo(.02, .04)
  shape.lineTo(.41, .02)
  shape.lineTo(.72, .33)
  shape.lineTo(.91, .55)
  shape.quadraticCurveTo(1.05, .71, .91, .84)
  shape.lineTo(.55, 1.12)
  shape.quadraticCurveTo(.27, 1.34, -.15, 1.26)
  shape.lineTo(-.29, 1.23)
  shape.lineTo(-.32, .95)
  shape.lineTo(-.25, .56)
  shape.closePath()
  for (const [y, z, rx] of [[.241, .202, .105], [.469, .137, .19],
    [.725, .03, .168], [.957, .023, .181], [.961, .433, .086]]) {
    const hole = new T.Path()
    hole.absellipse(z, y, rx, .064, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }
  return new T.ExtrudeGeometry(shape, {
    steps: 1, depth: .032, bevelSize: .005, bevelThickness: .004, bevelSegments: 1, curveSegments: 5,
  }).translate(0, 0, -.016).rotateY(-Math.PI / 2)
}

function ironwork(context) {
  const parts = fixtures(context, finish)
  const mat = 'anchorIron'
  const rib = { ...context.make.model(web()), range: 49, cast: false }
  const hub = web()
  const stud = { ...context.make.model(new T.CylinderGeometry(.045, .048, .056, 6).rotateZ(Math.PI / 2)), range: 33, cast: false }
  const eye = { ...context.make.model(new T.TorusGeometry(.073, .027, 7, 19).rotateY(Math.PI / 2)), range: 52, cast: false }
  const random = seedRandom(1876)
  const tint = () => new T.Color(0xffffff).multiplyScalar(.62 + .51 * random())
  const bar = { instance: 'box', range: 94 }
  const pin = new T.CylinderGeometry(.087, .087, 1, 14).rotateZ(Math.PI / 2)
  for (const [x, length] of [[53.85, 3.58], [64.24, 1.51]]) {
    const y = 2.829, z = 191.97
    const pos = (dx, h, dz) => V(x + dx, y + h, z + dz)
    parts.place(hub, mat, pos(0, .08, .034), V(29, .83, .71), undefined, 0x6e6151)
    parts.place(pin, mat, pos(0, .643, .316), V(1.88, 1, 1))
    for (const side of [-1, 1]) {
      parts.place(pin, mat, pos(.869 * side, .643, .316), V(.045, 1.29, 1.29), undefined, 0x958578)
    }
    for (let i = -10; i <= 10; i++) {
      parts.place(rib, mat, pos(.081 * i, 0, 0), V(1, 1, 1), undefined, tint())
    }
    for (let i = 0; i < 5; i++) {
      const h = .11 + .266 * i
      const span = [.5, .911, 1.29, 1.18, .83][i]
      const offset = [.21, .29, .31, .162, .038][i]
      parts.box(mat, x, y + h, z + offset, 1.814, .049, span, tint())
      if (i === 4) continue
      for (const dir of [-1, 1]) {
        parts.place(stud, mat, pos(dir * .836, h + .132, offset), V(1, 1, 1), undefined, tint())
      }
    }
    const long = length > 2
    const a = .34, dy = long ? .564 : .601
    const theta = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.atan2(dy, length))
    for (let i = -7; i <= 7; i++) {
      const dx = i * .073
      parts.place(bar, mat, pos(dx, .644 - dy / 2, a - length / 2),
        V(.031, .117, Math.hypot(length, dy)), theta, tint())
      if (long) parts.place(eye, mat, pos(dx, .081, a - length - .046), V(1, 1, 1), undefined, tint())
    }
    if (long) {
      const pitch = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .81)
      parts.place(bar, mat, pos(0, .28, -2.11), V(1.48, .066, .833), pitch)
      for (const side of [-1, 1]) {
        parts.place(bar, mat, pos(.698 * side, .29, -2.11), V(.075, .099, .861), pitch)
      }
    }
  }
}

export const site = definePlace({
  id: 'suspension-bridge-remains', origin: [64, 184], floor: bottom,
}, { skin: [footings, plinths, ironwork] })
