import { streetGrade } from '../river/rail-bed.js'
import { fieldPoint, fieldElevation } from '../trails/pitch.js'
import { build } from 'esbuild'
import { Scene, Vector3 } from 'three'
import { edgeZ, eyeHeight, inlandZ, walkY, junction } from '../parkway/profile.js'
import assert from 'node:assert/strict'
const bundle = await build({
  stdin: {
    contents: `
    export { structures } from './river/structures.js'
    export { terrain } from './river/terrain.js'
    export { crossings } from './reach.js'
    export { slope } from './bank.js'
    export { flightFloor,constrain } from './navigation.js'
  `,
    resolveDir: import.meta.dirname + '/..',
  },
  loader: { '.bin': 'binary', '.glsl': 'text', '.jpg': 'empty', '.avif': 'empty', '.webp': 'empty' },
  format: 'esm',
  bundle: true,
  target: 'node22',
  platform: 'node',
  write: false,
  minify: true,
})
const { structures, terrain, crossings, flightFloor, constrain, slope } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)
const scene = new Scene()
const { geo: land } = terrain(scene)
structures(scene)
const basic = { uuid: 'test' }
crossings(scene, { stone: basic, mortar: basic, dark: basic })
const p = new Vector3(),
  q = new Vector3()
const grids = new Scene()
slope(grids, null)
for (const geometry of [...grids.children.map((obj) => obj.geometry), land]) {
  const index = geometry.index.array,
    points = geometry.attributes.position
  let samples = 0,
    min = Infinity
  for (let j = 0; j < index.length; j += 3) {
    p.fromBufferAttribute(points, index[j])
    for (let k = 1; k < 3; k++) p.add(q.fromBufferAttribute(points, index[j + k]))
    p.multiplyScalar(1 / 3)
    if (p.y < 0) continue
    if (geometry === land && (p.x < -180 || p.x > 210 || p.z < -264 || p.z > -44)) continue
    const h = p.y
    p.y = 0
    constrain(p, q.copy(p))
    min = Math.min(min, p.y - h)
    samples++
  }
  console.log('Near bank faces', samples, 'minimum clearance', min.toFixed(3))
  assert.ok(samples > 0 && min >= eyeHeight - 0.001)
}
assert.ok(flightFloor(-241, 21) > 9.5)
for (const [start, z, grade, slope] of [
  [-242, 22.4, 7.81, 0],
  [-242, 14.62, 7.79, -0.013],
  [-193, -221.64, 6.92, 0.1],
  [-193, -226.73, 6.91, 0.1],
  [-193, -214.55, 6.94, 0.1],
]) {
  let previous = null
  for (let i = -32; i <= 32; i++) {
    const x = start + i / 4
    const h = flightFloor(x, z + (x - start) * slope) - eyeHeight
    assert.ok(Math.abs(h - grade) < 0.19, 'Island crossing at ' + x + ', ' + z + ' height ' + h)
    assert.ok(previous === null || Math.abs(h - previous) < 0.1)
    previous = h
  }
}
for (let i = -52; i <= 52; i++) {
  for (let j = -25; j <= 25; j++) {
    const { x, z } = fieldPoint(i, j)
    const offset = flightFloor(x, z) - eyeHeight - fieldElevation(i, j)
    assert.ok(Math.abs(offset) < 0.03, 'Playing surface at ' + i + ', ' + j)
  }
}
for (const edge of [-5.32, 0, 5.32]) {
  for (let i = -188; i <= 134; ++i) {
    const t = i / 2
    const x = t - 216,
      z = -102.56 + t * 0.006 + edge
    const grade = streetGrade(t)
    p.set(x, grade + 0.52, z)
    constrain(p, q.copy(p))
    const dy = p.y - grade - eyeHeight
    assert.ok(Math.abs(dy) < 0.38, 'Nicollet street clearance at ' + x + ', ' + z + ' offset ' + dy)
  }
}
assert.ok(flightFloor(-220, -100) < 10)
p.set(-215.4, 8.12, -102)
constrain(p, q.copy(p))
assert.ok(p.y < 10)
assert.ok(flightFloor(126, edgeZ(126)) >= walkY(126) + eyeHeight)
for (const [x,z,level] of [[419.82,145.77,13.21],[438.03,143.47,13.21],[394.75,-409.58,13.97],[413.17,-420.17,13.97]]){
  p.set(x,level+.28,z)
  constrain(p,q.copy(p))
  assert.ok(Math.abs(p.y-level-eyeHeight)<.19, 'Third Avenue landing at '+x+', '+z+' height '+p.y)
}
p.set(403.54,5.34,-403.12)
constrain(p,q.copy(p))
assert.ok(p.y<6.4)
const promenadeStart = 61
for (let i = 0; i <= Math.ceil(4 * (junction - promenadeStart)); ++i) {
  const x = Math.min(junction, promenadeStart + i / 4)
  const middle = (edgeZ(x) + inlandZ(x)) / 2
  assert.equal(flightFloor(x, middle), walkY(x) + eyeHeight, 'pavement at X ' + x)
}
