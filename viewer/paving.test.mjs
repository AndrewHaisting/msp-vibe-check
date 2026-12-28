import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import { MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three'
import { definePlace } from '../scene/places/define.mjs'
import { tileIndex } from '../scene/engine/space.js'
import { readSheets, surfaceLayer } from '../scene/engine/surfaces.js'
import { shapeSource } from '../scene/engine/shapes.js'
import { publish } from '../scene/engine/world.mjs'

const layout = {
  surface: 'paving', drape: true, range: 785, cast: false, reflect: false,
  attributes: { position: 3, layoutData: 4 },
}

function crossing(id, z, heading) {
  function stripes({ make, local }) {
    const corners = [[-5, z], [-5, z + 2], [5, z + 2], [5, z]]
    const data = corners.flatMap(([x, v]) => [...local([x, .25 * x, v]), v - z, x + 40, 1, 6])
    make.geometry(layout, new Float32Array(data), [0, 1, 2, 0, 2, 3])
  }
  return definePlace({ id, origin: [7, z + 1], floor: 0, heading }, { skin: stripes })
}

function streets() {
  const assets = new Map()
  const { tiles } = publish((name, bytes) => assets.set('./' + name, bytes),
    [crossing('upper-crossing', 2, 1.45), crossing('lower-crossing', 9, -.77)])
  tileIndex(tiles)
  const cache = { want: page => ({ value: readSheets(page, gunzipSync(assets.get(page.url))) }) }
  return { tiles, cache, assets }
}

test('pavement shares a draw across places and keeps the station and source of each crossing', () => {
  const { tiles, cache, assets } = streets()
  assert.equal(tiles.length, 2)
  for (const tile of tiles) {
    assert.ok(tile.onlyGround)
    assert.equal(tile.sheets.bytes, assets.get(tile.sheets.url).length)
    assert.equal(tile.sheets.draws, 1)
    assert.equal(tile.shadows, 0)
    const [{ shape, page }] = cache.want(tile.sheets).value.rows
    assert.deepEqual(page.owners, ['upper-crossing', 'lower-crossing'])
    const { position, layoutData } = shape.attributes
    let boundary = 0
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      if (Math.abs(x) < .00001) boundary++
      assert.ok(Math.abs(layoutData.getY(i) - x - 40) < 1e-5)
      assert.ok(Math.abs(position.getY(i) - .25 * x) < 1e-5)
      assert.equal(layoutData.getW(i), 6)
    }
    assert.ok(boundary >= 4)
  }
})

test('at 700 m the surface uses the tile budget and keeps both source hits through retirement', () => {
  const { tiles, cache } = streets()
  const scene = new Scene()
  const materials = { paving: new MeshBasicMaterial() }
  const layer = surfaceLayer(scene, { materials, renderer: { domElement: { height: 900 } } })
  const limits = { draws: 10, memory: 1000000 }
  const work = { preparing: true, begin: () => true }
  const eye = new Vector3(0, 700, 0)
  const candidates = tiles.map(tile => ({ tile, distance: tile.box.distanceToPoint(eye) }))
  assert.equal(layer.select(candidates, cache, null, 900, limits).draws, 2)
  layer.update(eye, work)
  scene.updateMatrixWorld()
  for (const x of [-2, 2]) for (const z of [3, 10]) {
    const ray = new Raycaster(new Vector3(x, 8, z), new Vector3(0, -1, 0))
    ray.layers.set(1)
    const hits = []
    layer.inspect(ray, hits)
    assert.equal(hits.length, 1)
    const target = hits[0].object.userData.source
    const result = shapeSource(target.page, hits[0], target)
    assert.equal(result.tile, x < 0 ? '-1,0' : '0,0')
    assert.equal(result.site, z === 3 ? 'upper-crossing' : 'lower-crossing')
    assert.equal(result.source, 'stripes')
    assert.ok(Math.abs(result.point[1] - x * .25) < 1e-5)
  }
  assert.equal(layer.select(candidates, cache, null, 900, { draws: 4, memory: 1000000 }).draws, 1)
  assert.equal(scene.children.length, 1)
  assert.equal(layer.select(candidates, cache, null, 900, { draws: 4, memory: 1 }).draws, 0)
  assert.equal(scene.children.length, 0)
})
