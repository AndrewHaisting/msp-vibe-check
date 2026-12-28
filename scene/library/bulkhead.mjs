import { ENAMEL, GALVANIZED, OPAL, RUBBER } from './mason.js'
import { oval, turned, wire } from './turning.mjs'

const iron = 0x385450, pale = 0x739087, metal = 0xa49c85, seal = 0x232220
const sides = [-1, 1]
const glass = .054, neck = .051, shoulder = .091, guard = .065

export function arches() {
  const rails = []
  function span(cross, offset, clearance, radius) {
    const inset = cross ? Math.max(0, Math.abs(offset) - neck) : Math.abs(offset)
    const r = Math.sqrt(clearance ** 2 - inset ** 2)
    const at = (u, z) => cross ? [u, offset, z] : [offset, u, z]
    const path = []
    for (let j = 0; j <= 20; j++) {
      const a = Math.PI * j / 20
      const u = Math.cos(a) * r, z = shoulder + Math.sin(a) * r
      if (j === 10 && !cross) path.push(at(neck, z))
      path.push(at(u + (cross ? 0 : j < 10 ? neck : -neck), z))
    }
    rails.push({ path, radius, normal: cross ? [0, 1, 0] : [1, 0, 0] })
  }
  for (const y of [-.087, -.044, 0, .044, .087]) span(true, y, guard, .0026)
  for (const x of [-.024, .024]) span(false, x, guard + .0046, .0028)
  return rails
}

export function guardClearance() {
  let gap = Infinity
  for (const { path, radius } of arches()) for (let i = 1; i < path.length; i++) {
    for (let j = 0; j <= 8; j++) {
      const [x, y, z] = path[i].map((v, k) => v + (path[i - 1][k] - v) * j / 8)
      gap = Math.min(gap, Math.hypot(x, Math.max(0, Math.abs(y) - neck), z - shoulder) - glass - radius)
    }
  }
  return gap
}

function screw(make, x, y, z, size, angle) {
  const head = [x, y, z]
  const ring = (profile, color, n) =>
    turned(make, GALVANIZED, head, profile.map(([r, h]) => [r * size, h * size]), color, n, Math.round(y * 1e3), 19)
  ring([[1.45, -.02], [1.45, .16], [1.39, .22], [.65, .22]], 0x776d58, 22)
  ring([[1, .22], [1.06, .3], [1.06, .78], [.92, .91], [.001, .91]], metal, 6)
  const slot = s => [x + Math.cos(angle) * size * s, y + Math.sin(angle) * size * s, z + .919 * size]
  make.beam(RUBBER, slot(-.8), slot(.8), size * .23, size * .046, 0x29221b, 3, [0, 0, 1])
}

function flange(make, sign) {
  const y = sign * .147
  make.box(ENAMEL, -.024, .024, y - .019, y + .019, -.021, .016, iron, 2, 46)
  turned(make, ENAMEL, [0, y, 0], [[.019, .015], [.018, .021], [.016, .023], [.005, .023]], pale, 20, 45, 41)
  screw(make, 0, y, .023, .0084, sign * .51)
  for (const s of sides) {
    const x = s * .078, h = sign * .046
    make.box(ENAMEL, x - .011, x + .011, h - .013, h + .013, .025, .071, iron, 9, 36)
    turned(make, ENAMEL, [x, h, .061], [[.012, 0], [.0115, .012], [.0095, .014], [.003, .014]], pale, 16, 65, 36)
    screw(make, x, h, .075, .0057, s * sign * .87)
    make.beam(GALVANIZED, [x, h + .006, .072], [s * .064, h + .006, .092], .005, .006, metal, 17)
  }
}

export function bulkhead(make) {
  if (guardClearance() < .007) throw Error('Steel guard touches glass')
  function shell(kind, profile, tint, age, sides = 32) {
    make.loft(kind, profile.map(([r, z]) => oval(r, neck, z, sides)), tint, 18, age)
  }
  shell(ENAMEL, [[.069, -.025], [.071, .012], [.069, .036], [.064, .053], [.064, .065], [.059, .076]], iron, 41)
  shell(ENAMEL, [[.069, .059], [.072, .061], [.072, .074], [.068, .081], [.06, .081], [.055, .078]], pale, 36)
  const diffuser = Array.from({ length: 9 }, (_, j) =>
    [glass * Math.cos(j * Math.PI / 16) + .00001, shoulder + glass * Math.sin(j * Math.PI / 16)])
  shell(OPAL, [[glass, .075], ...diffuser], 0xfff4cf, 85)
  make.detail(.018, () => {
    shell(RUBBER, [[.06, .077], [.059, .084], [.055, .085], [.053, .083]], seal, 12)
    for (const { path, radius, normal } of arches()) wire(make, ENAMEL, path, radius, normal, iron, 4, 64)
    wire(make, ENAMEL, oval(guard, neck, shoulder), .0038, [0, 0, 1], iron, 113, 65, 10, true)
    for (const sign of sides) flange(make, sign)
  })
  make.detail(.0055, () => {
    for (const height of [.016, .022, .046, .059])
      wire(make, ENAMEL, oval(height < .03 ? .07 : .067, neck, height), .00185, [0, 0, 1], pale, 32, 69, 7, true)
    for (let i = 1; i < 11; i++) {
      const a = i * .133
      const rim = oval(glass * Math.cos(a) - .00042, neck, shoulder + glass * Math.sin(a) - .00033, 36)
      wire(make, OPAL, rim, .00125, [0, 0, 1], 0xffe9c5, i, 60, 6, true)
    }
    for (const s of sides) for (const side of sides) {
      const x = .0238 * s, y = side * .157
      make.beam(ENAMEL, [x, y, .003], [x, side * .116, .026], .0033, .006, pale, 36)
    }
  })
}

export const caseModel = {
  draw: bulkhead, file: 'scene/library/bulkhead.mjs', surface: 'hardware', size: .34,
  lighting: { emitter: [0, 0, .094, .058], length: neck, shadow: [0, 0, .064, .205] },
}

export function mountBulkhead({ make, light }, at, normal, { tint = 0xffd9a0, power = 5.3, reach = 10, seed = 0 } = {}) {
  const [x, y, z] = at
  const [nx, , nz] = normal
  make.place('bulkhead', at, .34, seed, 1, { yaw: Math.atan2(nx, nz) })
  light.lamp([x + nx * .29, y, z + nz * .29], tint, power, reach, normal, -2, 3.5, [.29, .076, .056, .15])
}
