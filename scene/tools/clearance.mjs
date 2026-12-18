// Exercise the same geometry as the viewer in Node, ignoring image bytes.
import { build } from 'esbuild'
import { Scene, Vector3, Matrix4, Triangle, Box3 } from 'three'
import { pilot } from '../../viewer/voyage.js'
import { length, station } from '../river/course.js'
import { edgeZ, eyeHeight, walkY, walkZ, start, junction } from '../parkway/profile.js'
import assert from 'node:assert/strict'
const bundle = await build({
  stdin: {
    contents: `
    export { structures } from './river/structures.js'
    export { terrain } from './river/terrain.js'
    export { floorHeight as ground } from './river/ground.js'
    export { slope } from './bank.js'
    export { hillside } from './east-approach.js'
    export { crossings } from './reach.js'
    export { flightFloor,constrain } from './navigation.js'
    export { approach } from '../viewer/voyage.js'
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
const { structures, terrain, ground, approach, flightFloor, constrain, slope, hillside, crossings } =
  await import(
    'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
  )
const scene = new Scene()
terrain(scene)
structures(scene)
const basic = { uuid: 'test' }
crossings(scene, { stone: basic, mortar: basic, dark: basic })
scene.updateMatrixWorld()
const p = new Vector3(),
  q = new Vector3(),
  size = new Vector3(),
  matrix = new Matrix4()
// Vertical descent at the centre of every above-water face. The
// corridor mesh alone lies several metres below some of these.
const grids = new Scene()
slope(grids, null)
hillside(grids, { stone: { map: null } })
for (const { geometry } of grids.children) {
  const index = geometry.index.array,
    points = geometry.attributes.position
  let samples = 0,
    min = Infinity
  for (let j = 0; j < index.length; j += 3) {
    p.fromBufferAttribute(points, index[j])
    for (let k = 1; k < 3; k++) p.add(q.fromBufferAttribute(points, index[j + k]))
    p.multiplyScalar(1 / 3)
    if (p.y < 0) continue
    const h = p.y
    p.y = 0
    constrain(p, q.copy(p))
    min = Math.min(min, p.y - h)
    samples++
  }
  console.log('Near bank faces', samples, 'minimum clearance', min.toFixed(3))
  assert.ok(samples > 0 && min >= eyeHeight - 0.001)
}
assert.ok(flightFloor(-241, 21) > 9.5) // West Island Avenue
assert.ok(flightFloor(-220, -100) < 10) // open cut under Nicollet Street
assert.ok(flightFloor(126, edgeZ(126)) >= walkY(126) + eyeHeight)
// Check with every terrain overlay loaded. Stepping off the path into
// flight must leave the eyes at exactly the same height.
for (let i = 0; i <= Math.ceil(4 * (junction - start)); ++i) {
  const x = Math.min(junction, start + i / 4)
  assert.equal(flightFloor(x, walkZ(x)), walkY(x) + eyeHeight, 'pavement at X ' + x)
}
// Regression cases for a bluff crossing at the U, the gorge rim and
// the foot of Ford's spillway. These use the actual triangulated bank.
for (const [x, z] of [
  [1838, -1476],
  [5915, -2422],
  [9242, -66],
  [-241, 21],
  [126, edgeZ(126)],
]) {
  const origin = new Vector3(x, flightFloor(x, z) + 0.03, z)
  const s = station(x, z)
  pilot(s, 1, q)
  const join = approach(origin, q, 170)
  if (x > 1000) assert.ok(join.duration > 0)
  p.copy(origin)
  const prev = p.clone()
  const steps = Math.ceil((join.duration || 1.55) * 60)
  for (let i = 1; i <= steps; i++) {
    const view = pilot(s, 1, p)
    join.adjust(p, i / 60, i / steps, view)
    assert.ok(p.y >= flightFloor(p.x, p.z))
    assert.ok(p.distanceTo(prev) < 3.1)
    prev.copy(p)
  }
  assert.ok(p.distanceTo(q) < 0.01)
}
const route = [],
  blocked = []
for (let s = 0; s <= length; s += 0.5) {
  pilot(s, 1, p)
  const gap = p.y - ground(p.x, p.z)
  if (gap < 1) blocked.push({ s, gap })
  route.push(p.clone())
}
console.log('Terrain samples', route.length, 'blocked', blocked.length, blocked.slice(0, 3))
// Transform each sample to the local unit box. Subtract its half extents
// before measuring the distance in world metres, including diagonal beams.
for (const obj of scene.children) {
  if (!obj.geometry?.attributes.finish) continue
  if (!obj.isInstancedMesh) {
    const geo = obj.geometry
    if (!geo.boundingSphere) geo.computeBoundingSphere()
    const sphere = geo.boundingSphere.clone().applyMatrix4(obj.matrixWorld)
    const candidates = route.filter((v) => sphere.distanceToPoint(v) < 60)
    let min = Infinity,
      nearest
    const tri = new Triangle(),
      bounds = new Box3()
    const indexed = geo.index?.array,
      vertices = geo.attributes.position
    for (let i = 0; i < (indexed?.length ?? vertices.count); i += 3) {
      tri.a.fromBufferAttribute(vertices, indexed?.[i] ?? i).applyMatrix4(obj.matrixWorld)
      tri.b.fromBufferAttribute(vertices, indexed?.[i + 1] ?? i + 1).applyMatrix4(obj.matrixWorld)
      tri.c.fromBufferAttribute(vertices, indexed?.[i + 2] ?? i + 2).applyMatrix4(obj.matrixWorld)
      bounds.setFromPoints([tri.a, tri.b, tri.c]).expandByScalar(Math.min(min, 60))
      for (const v of candidates) {
        if (!bounds.containsPoint(v)) continue
        tri.closestPointToPoint(v, q)
        const gap = v.distanceTo(q)
        if (gap < min) {
          min = gap
          nearest = v
        }
      }
    }
    console.log(
      obj.name,
      Number.isFinite(min) ? min.toFixed(2) : '>60',
      nearest?.toArray().map(Math.round) ?? '',
    )
    if (min < 1.2) blocked.push({ name: obj.name, gap: min })
    continue
  }
  const sphere = obj.boundingSphere.clone().applyMatrix4(obj.matrixWorld)
  const points = route.filter((v) => sphere.distanceToPoint(v) < 10)
  let min = Infinity,
    nearest
  for (let i = 0; i < obj.count; i++) {
    obj.getMatrixAt(i, matrix)
    matrix.premultiply(obj.matrixWorld)
    size.setFromMatrixScale(matrix)
    matrix.invert()
    for (const v of points) {
      q.copy(v).applyMatrix4(matrix)
      const dx = Math.max(0, Math.abs(q.x) - 0.5) * size.x
      const dy = Math.max(0, Math.abs(q.y) - 0.5) * size.y
      const dz = Math.max(0, Math.abs(q.z) - 0.5) * size.z
      const d = dx * dx + dy * dy + dz * dz
      if (d < min) {
        min = d
        nearest = v
      }
    }
  }
  const gap = Math.sqrt(min)
  console.log(obj.name, gap.toFixed(2), nearest?.toArray().map(Math.round))
  if (gap < 1.2) blocked.push({ name: obj.name, gap })
}
assert.equal(blocked.length, 0, 'Guided flight clearance')
