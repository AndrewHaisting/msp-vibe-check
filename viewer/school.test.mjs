import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { gunzipSync } from 'node:zlib'
import { publish } from '../scene/engine/world.mjs'
import { readTile } from '../scene/engine/packet.js'
import { readShape, drawShape, scaleReflection, shapeSource } from '../scene/engine/shapes.js'
import { mirrorDetail } from '../scene/trails/mirror.js'
import { definePlace } from '../scene/places/define.mjs'
import { schoolWing } from '../scene/places/delasalle/wing.mjs'
import { site } from '../scene/places/delasalle/recipe.mjs'

function rooms() {
  const wing = definePlace({ id: site.id, origin: site.origin, floor: site.floor }, { skin: schoolWing })
  const data = new Map()
  const { tiles } = publish((key, bytes) => data.set('./' + key, bytes), [wing])
  const [part] = readTile(gunzipSync(data.get(tiles[0].url)))
  const page = part.pages.find(p => p.surface === 'schoolRoom')
  const shape = readShape(page, page.data ?? gunzipSync(data.get(page.url)))
  const frame = new T.Matrix4().makeTranslation(site.origin[0], 0, site.origin[1])
  return { page, shape, frame }
}

test('the opening keeps the bright school windows in view and out of the small mirror', () => {
  const { page, shape, frame } = rooms()
  const mirror = new T.Scene()
  const register = mirrorDetail(mirror)
  const initial = Array.from(shape.userData.instanceMatrix.array)
  assert.equal(page.reflect, 'scaled')
  assert.equal(page.count, 14)
  for (let run = 0; run < 2; run++) {
    const mesh = drawShape(page, shape, new T.MeshStandardMaterial())
    scaleReflection(mesh, register, frame)
    const { filterReflection, retire } = mesh.userData
    const inverse = frame.clone().invert()
    filterReflection(new T.Vector3(13.2, 1.85, 141).applyMatrix4(inverse), 846, 900)
    assert.equal(mesh.count, 14)
    assert.equal(mesh.layers.isEnabled(1), true)
    assert.equal(mesh.layers.isEnabled(0), false)
    filterReflection(new T.Vector3(-65, 10, 0).applyMatrix4(inverse), 846, 900)
    assert.equal(mesh.layers.isEnabled(0), true)
    for (let i = 0; i < page.count; i++) {
      const hit = { object: mesh, instanceId: i, point: new T.Vector3() }
      const pose = new T.Matrix4()
      mesh.getMatrixAt(i, pose)
      const original = initial.findIndex((x, k) => !(k % 16) && pose.elements.every((v, j) => initial[k + j] === v)) / 16
      assert.ok(original >= 0)
      const expected = page.sources[page.ends.findIndex(end => original < end)]
      assert.equal(shapeSource(page, hit, { site: site.id }).source, expected)
    }
    const remote = new T.Vector3(0, 5, 1000)
    mirror.userData.coarseWater(remote, 60)
    assert.equal(mesh.count, 0)
    mirror.userData.restoreDetail()
    assert.equal(mesh.count, 14)
    retire()
    mirror.userData.coarseWater(remote, 60)
    assert.equal(mesh.count, 14)
    mesh.dispose()
  }
})
