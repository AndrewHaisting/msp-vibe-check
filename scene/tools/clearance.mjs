// Exercise the same geometry as the viewer in Node, ignoring image bytes.
import { build } from 'esbuild'
import { Scene, Vector3, Matrix4 } from 'three'
import { pilot } from '../../viewer/voyage.js'
import { length } from '../river/course.js'
import assert from 'node:assert/strict'
const bundle = await build({
  stdin: {
    contents: `
    export { structures } from './river/structures.js'
    export { terrain } from './river/terrain.js'
    export { ground } from './river/ground.js'
  `,
    resolveDir: import.meta.dirname + '/..',
  },
  loader: { '.jpg': 'empty', '.avif': 'empty', '.webp': 'empty' },
  format: 'esm',
  bundle: true,
  write: false,
  minify: true,
})
const { structures, terrain, ground } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)
const scene = new Scene()
terrain(scene)
structures(scene)
scene.updateMatrixWorld()
const p = new Vector3(),
  q = new Vector3(),
  size = new Vector3(),
  matrix = new Matrix4()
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
  if (!obj.isInstancedMesh || !obj.geometry.attributes.finish) continue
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
