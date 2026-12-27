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
const { structures, terrain, crossings, flightFloor, constrain, slope } =
  await import(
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
assert.ok(flightFloor(-220, -100) < 10)
assert.ok(flightFloor(126, edgeZ(126)) >= walkY(126) + eyeHeight)
const promenadeStart = 61
for (let i = 0; i <= Math.ceil(4 * (junction - promenadeStart)); ++i) {
  const x = Math.min(junction, promenadeStart + i / 4)
  const middle = (edgeZ(x) + inlandZ(x)) / 2
  assert.equal(flightFloor(x, middle), walkY(x) + eyeHeight, 'pavement at X ' + x)
}
