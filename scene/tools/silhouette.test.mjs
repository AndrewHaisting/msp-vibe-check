import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { sortParts, partCount } from '../footprint.js'
import {
  BoxGeometry,
  InstancedMesh,
  MeshBasicMaterial,
  Matrix4,
  Color,
  InstancedBufferAttribute,
} from 'three'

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
