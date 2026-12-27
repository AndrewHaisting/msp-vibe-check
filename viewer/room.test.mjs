import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { compile } from '../scene/engine/compile.mjs'
import { geometry } from '../scene/engine/mesh.js'
import { bauhaus } from '../scene/districts/tyler/bauhaus.js'
import { taproom } from '../scene/districts/tyler/taproom.js'
import { WINDOW, GLASS } from '../scene/library/mason.js'

test('the patio has an unfilled opening through to a two-sided room with separate clear panes', () => {
  const buffers = []
  const { pages } = compile(group => group('skin', bauhaus, taproom), data => buffers.push(gunzipSync(data)) - 1)
  const solid = new MeshBasicMaterial()
  const glass = new MeshBasicMaterial({ side: DoubleSide })
  const objects = pages.filter(p => !p.model).map(page => {
    const shape = geometry(page, buffers[page.url])
    const kinds = shape.attributes.trait
    for (let i = 0; i < kinds.count; i++) {
      assert.equal(kinds.getX(i) === WINDOW, page.surface === 'window')
      assert.notEqual(kinds.getX(i), GLASS)
    }
    return new Mesh(shape, page.surface === 'window' ? glass : solid)
  })
  const first = (start, direction) => new Raycaster(new Vector3(...start), new Vector3(...direction)).intersectObjects(objects)[0]
  const entry = first([-49, 17.3, -96.4], [1, 0, 0])
  assert.ok(entry.point.x > -29 && entry.point.x < -25)
  const roof = first([-41, 16.9, -96.4], [0, 1, 0])
  assert.ok(roof.point.y > 22 && roof.point.y < 26)
  for (const [z, dir] of [[-84, -1], [-91, 1]]) {
    const pane = first([-6.86, 16.62, z], [0, 0, dir])
    assert.equal(pane.object.material, glass)
    assert.ok(Math.abs(pane.point.z + 88.44) < .01)
  }
  for (const object of objects) object.geometry.dispose()
  solid.dispose()
  glass.dispose()
})
