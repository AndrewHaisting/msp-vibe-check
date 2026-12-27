import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { silhouette, stations } from '../river/silhouette.js'
import { web } from '../river/profiles.js'
import { sortParts, partCount } from '../footprint.js'
import {
  BufferGeometry,
  BufferAttribute,
  BoxGeometry,
  InstancedMesh,
  MeshBasicMaterial,
  Matrix4,
  Color,
  InstancedBufferAttribute,
} from 'three'

test('retain narrow bends and width changes even when the centerline is straight', () => {
  const rows = Array.from({ length: 15 }, (_, i) => web(i, 0, 1, 4, 3))
  assert.deepEqual(stations(rows), [0, 14])
  rows[8][3][0] += 0.4
  assert.deepEqual(stations(rows), [0, 7, 8, 9, 14])
})

test('preserve panels, caps and face winding across multiple shortened lofts', () => {
  const n = 67,
    f = 3,
    size = 4 * n + 2,
    g = f + size + 4
  const quads = Array.from({ length: g + size + 1 }, (_, i) => {
    const j = i * 4
    return (i % 2 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((k) => k + j)
  })
  const geo = new BufferGeometry()
  const input = new Uint32Array(quads.flat())
  geo.setIndex(new BufferAttribute(input, 1))
  const first = [0, n],
    second = [0, 2, 23, n]
  silhouette(geo, [
    { first: f, stops: first },
    { first: g, stops: second },
  ])
  function reduced(start, stopList) {
    const side = (t) => start + 1 + 4 * t + (t === n - 1 ? 1 : 0)
    const keep = [quads[start], quads[start + size - 5]]
    for (let i = 1; i < stopList.length; i++) {
      for (let j = 0; j < 4; j++) {
        const a = quads[side(stopList[i - 1]) + j]
        const b = quads[side(stopList[i] - 1) + j]
        keep.push(a.map((p) => (p % 4 < 2 ? p : b.find((q) => q % 4 === p % 4))))
      }
    }
    return keep
  }
  const expected = [
    ...quads.slice(0, f),
    ...reduced(f, first),
    ...quads.slice(f + size, g),
    ...reduced(g, second),
    quads.at(-1),
  ]
  assert.deepEqual(geo.userData.proxy.index.array, new Uint32Array(expected.flat()))
  assert.deepEqual(geo.index.array, new Uint32Array(quads.flat()))
  assert.equal(geo.userData.mirror, geo.userData.proxy)
})

test('keep signal lamps across the water and release subpixel window frames in distance order', () => {
  const geometry = new BoxGeometry()
  const mesh = new InstancedMesh(geometry, new MeshBasicMaterial(), 24)
  const paint = new InstancedBufferAttribute(new Float32Array(mesh.count * 4), 4)
  geometry.setAttribute('finish', paint)
  for (let i = 0; i < mesh.count; i++) {
    mesh.setMatrixAt(i, new Matrix4().makeScale(0.1, 0.8, 0.05).setPosition(i, 0, 0))
    mesh.setColorAt(i, new Color(i, 0, 0))
    paint.setXYZW(i, i === 9 ? 6 : i === 16 ? -4 : 0.13, i, 0, 0)
  }
  const widths = sortParts(mesh)
  assert.equal(partCount(widths, 0), 24)
  assert.equal(partCount(widths, 0.28), 2)
  for (let i = 0; i < mesh.count; i++) {
    assert.equal(paint.getY(i), mesh.instanceColor.getX(i))
    assert.equal(paint.getY(i), mesh.instanceMatrix.array[i * 16 + 12])
  }
})
