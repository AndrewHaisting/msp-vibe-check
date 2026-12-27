import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { BoxGeometry, Frustum, InstancedMesh, PerspectiveCamera, Vector3 } from 'three'
import { decode } from '../scene/engine/codec.js'
import { compile } from '../scene/engine/compile.mjs'
import { cell } from '../scene/engine/manifest.js'
import { placeInstances } from '../scene/engine/instances.js'
import { WOOD } from '../scene/library/mason.js'

function coverage({ position, index }, size, normal) {
  const mask = new Uint8Array(128 ** 2)
  const u = new Vector3(0, 1, 0).cross(normal)
  if (u.length() < .01) u.set(1, 0, 0)
  u.normalize()
  const v = normal.clone().cross(u)
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const p = new Vector3().fromArray(position, i).multiplyScalar(54 / size)
    points.push([64 + u.dot(p), 64 + v.dot(p)])
  }
  const edge = ([a, b], [c, d], x, y) => (c - a) * (y - b) - (d - b) * (x - a)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = [points[index[i]], points[index[i + 1]], points[index[i + 2]]]
    const [a, b, c] = triangle
    const sign = Math.sign(edge(a, b, ...c))
    if (!sign) continue
    const bounds = k => {
      const values = triangle.map(p => p[k])
      return [Math.ceil(Math.min(...values)), Math.floor(Math.max(...values))]
    }
    const [left, right] = bounds(0), [top, bottom] = bounds(1)
    for (let x = left; x <= right; x++) for (let y = top; y <= bottom; y++) {
      if (sign * edge(a, b, x, y) >= 0 && sign * edge(b, c, x, y) >= 0 && sign * edge(c, a, x, y) >= 0)
        mask[x + y * 128] = 1
    }
  }
  return mask
}

function score(shapes, size, direction) {
  const normal = new Vector3(...direction).normalize()
  const [a, b] = shapes.map(shape => coverage(shape, size, normal))
  let area = 0, shared = 0
  for (let i = 0; i < a.length; i++) {
    area += a[i] | b[i]
    shared += a[i] & b[i]
  }
  return shared / area
}

test('coarse hardware retains material boundaries and projected area', () => {
  const data = []
  const { pages } = compile(group => group('skin', function lamps({ make }) {
    make.place('bulkhead', [0, 0, 0], .34)
    make.place('bistro', [3, 0, 0], .143)
  }), packet => data.push(decode(gunzipSync(packet))) - 1)
  for (const model of ['bulkhead', 'bistro']) {
    const [shell, body] = ['shell', 'body'].map(role => pages.find(p => p.model === model && p.role === role))
    assert.ok(!shell.tier && body.tier > 0 && body.triangles > shell.triangles * 4)
    const shapes = [shell, body].map(page => data[page.url])
    const kinds = shapes.map(({ traits }) => new Set(traits.filter((_, i) => i % 8 === 4)))
    assert.deepEqual(kinds[0], kinds[1])
    for (const direction of [[0, 0, 1], [0, 1, 0], [1, 0, 0], [1, 1, 1], [-1, .5, 1], [2, -1, 3]]) {
      const similarity = score(shapes, body.size, direction)
      assert.ok(similarity > .75, model + ' ' + direction + ' ' + similarity)
    }
  }
})

test('a loaded body fully replaces its shell and offscreen copies no longer draw', () => {
  const camera = new PerspectiveCamera(65, 1, .08, 400)
  const frustum = new Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  const items = cell([-1, -60, 2].flatMap(z => [0, 0, z, .34, 1, 0, 0, 0]), [{}], 'example')
  const [body, shell] = ['body', 'shell'].map(role => {
    const mesh = new InstancedMesh(new BoxGeometry(), undefined, items.length)
    placeInstances(mesh, items, { size: .34, error: role === 'body' ? .017 : 0, surface: 'hardware', role })
    return { ...mesh.userData, depths: () => Array.from({ length: mesh.count }, (_, i) => mesh.userData.item(i).at[2]) }
  })
  shell.filter(camera.position, 800, frustum)
  assert.deepEqual(shell.depths(), [-1, -60])
  body.filter(camera.position, 800, frustum)
  shell.filter(camera.position, 800, frustum, body.active)
  assert.deepEqual(body.depths(), [-1])
  assert.deepEqual(shell.depths(), [-60])
  body.filter(camera.position, 4800, frustum)
  shell.filter(camera.position, 4800, frustum, body.active)
  assert.deepEqual(body.depths(), [-1, -60])
  assert.deepEqual(shell.depths(), [])
})

test('a broad continuous support remains in the static shadow bake', () => {
  const { pages } = compile(group => group('skin', function siding({ make }) {
    make.box(WOOD, 0, 3.6, 0, .36, 0, .02, 0x444444)
    make.box(WOOD, 0, .06, 0, .06, 0, .02, 0x444444)
  }), () => '')
  assert.equal(pages[0].tier, 0)
  assert.ok(pages[1].tier > 0)
})
