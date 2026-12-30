import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import { PerspectiveCamera, MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three'
import { definePlace } from '../scene/places/define.mjs'
import { tileIndex, detailDistance, approachDistance, releaseDistance } from '../scene/engine/space.js'
import { readSheets, surfaceLayer } from '../scene/engine/surfaces.js'
import { shapeSource } from '../scene/engine/shapes.js'
import { pavingStrips } from '../scene/library/strips.mjs'
import { fadeMaterial } from '../scene/engine/reveal.js'
import { publish } from '../scene/engine/world.mjs'

const layout = {
  surface: 'paving', drape: true, range: 785, cast: false, reflect: false,
  attributes: { position: 3, layoutData: 4 },
}

function crossing(id, z, heading, reflect = false) {
  function stripes({ make, local }) {
    const corners = [[-5, z], [-5, z + 2], [5, z + 2], [5, z]]
    const data = corners.flatMap(([x, v]) => [...local([x, .25 * x, v]), v - z, x + 40, 1, 6])
    make.geometry({ ...layout, reflect }, new Float32Array(data), [0, 1, 2, 0, 2, 3])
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

test('a nearby reflected surface loads before a turn even when hidden from the main camera', () => {
  const camera = new PerspectiveCamera(60, 1, .1, 5000)
  const sight = { begin() {}, check: () => false, stop() {} }
  const limits = { draws: 10, memory: 1000000 }
  function select(reflect, distance, budget = limits) {
    const { tiles } = publish(() => {}, [crossing('quay', 2, 0, reflect)])
    tileIndex(tiles)
    const layer = surfaceLayer(new Scene(), { renderer: { domElement: { height: 900 } } }, sight)
    const candidates = tiles.map(tile => ({ tile, distance }))
    return layer.select(candidates, { want: () => ({}) }, camera, 900, budget).draws
  }
  assert.ok(select(true, 50) > 0)
  assert.equal(select(false, 50), 0)
  assert.equal(select(true, 50, { ...limits, memory: 1 }), 0)
  assert.equal(select(true, 200), 0)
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

test('approaching and receding pavement agree inside the fade', () => {
  const { tiles, cache } = streets()
  const scene = new Scene()
  const materials = { paving: new MeshBasicMaterial() }
  const layer = surfaceLayer(scene, { materials, renderer: { domElement: { height: 900 } } })
  const tile = tiles[0]
  function at(depth) {
    const eye = new Vector3(0, tile.approach.max.y + depth, 5)
    layer.select([{ tile, distance: tile.box.distanceToPoint(eye), depth }], cache, null, 750,
      { draws: 10, memory: 1000000 })
    layer.update(eye, { preparing: true, begin: () => true })
    return scene.children[0]?.userData.opacity ?? 0
  }
  const entering = at(793)
  assert.ok(entering > 0 && entering < 1)
  assert.equal(at(756), 1)
  assert.equal(at(793), entering)
  assert.equal(at(821), 0)
  assert.equal(at(1020), 0)
  assert.equal(at(793), entering)
})

test('a tower cannot bring a dark road up through the illuminated survey', () => {
  const lane = i => ({
    key: i + ',0', clip: [128 * i, 0, 128 * i + 128, 128],
    bounds: [128 * i, 2, 1, 128 * i + 128, 105, 100],
    sheets: { bounds: [128 * i, 2, 1, 128 * i + 128, 5, 100], range: 785 },
  })
  const [a, b, c] = [5, 6, 7].map(lane)
  const search = tileIndex([a, b, c])
  const eye = new Vector3(336, 810, 65)
  assert.ok(search(eye).includes(c))
  assert.equal(b.approach, c.approach)
  assert.notEqual(a.approach, b.approach)
  const limit = 785 * 1.2 / (2 * Math.tan(28 * Math.PI / 180))
  assert.ok(b.box.distanceToPoint(eye) < limit)
  assert.ok(b.approach.distanceToPoint(eye) > limit)
  assert.ok(a.approach.distanceToPoint(eye) < limit)
  assert.ok(detailDistance(b.box.distanceToPoint(eye), eye.y) < approachDistance)
  assert.ok(detailDistance(1480, 1480) > releaseDistance)
  assert.equal(detailDistance(501, 5), 501)
  assert.equal(detailDistance(995, 190, 170), 995)
})

function slopedWalk(id, claim, heading = Math.PI / 2) {
  function walkway(builder) {
    builder.make.reserveGround(claim)
    const path = pavingStrips(builder, 'slabs', { survey: true })
    path.add([[-4, -1, 2], [0, 0, 6], [4, 1, 10]].map(([x, y, s]) =>
      [[x, y, 1, s, 0, 0, 2], [x, y, 3, s, 2, 2, 0]]))
    path.finish()
  }
  return definePlace({ id, origin: [1, 2], heading, floor: 0 }, { skin: walkway })
}

test('a graded strip reserves its rotated parcels even without replacing the survey mesh', () => {
  const park = slopedWalk('promenade', [-1, -5, 1, 3])
  const build = bounds => publish(() => {}, [park, slopedWalk('ramp', bounds)])
  assert.doesNotThrow(() => build([1, -5, 3, 3]))
  assert.throws(() => build([.99, -5, 3, 3]), /promenade and ramp/)
  assert.throws(() => build([1, 1, 2, 1]), /Invalid ground parcel/)
})

test('the survey overlay follows the pavement, slope and fade on both sides of a tile cut', () => {
  const assets = new Map()
  const walk = slopedWalk('landing', [-1, -5, 1, 3], .28)
  const { tiles } = publish((name, bytes) => assets.set('./' + name, bytes), [walk])
  assert.equal(tiles.length, 2)
  tileIndex(tiles)
  const cache = { want: page => ({ value: readSheets(page, gunzipSync(assets.get(page.url))) }) }
  const materials = { slabs: fadeMaterial(new MeshBasicMaterial()) }
  const scene = new Scene()
  const cover = { project(mesh) { return { source: mesh.geometry } } }
  const layer = surfaceLayer(scene, { materials, renderer: { domElement: { height: 900 } }, cover })
  const lens = new PerspectiveCamera(60, 1, .1, 5000)
  lens.position.set(0, 160, 2)
  lens.lookAt(0, 0, 2)
  lens.updateMatrixWorld()
  const work = { preparing: false, begin: () => true }
  const candidates = tiles.map(tile => ({ tile, distance: tile.box.distanceToPoint(lens.position) }))
  assert.equal(layer.select(candidates, cache, lens, 900, { draws: 20, memory: 1000000 }).draws, 4)
  layer.update(lens.position, work)
  for (const mesh of scene.children) {
    const { normal, uv, position, tileOpacity } = mesh.geometry.attributes
    assert.equal(tileOpacity.getX(0), 0)
    assert.ok(tileOpacity.getY(0) > 0 && tileOpacity.getY(0) < 1)
    assert.equal(tileOpacity.getY(0), Math.fround(mesh.userData.opacity))
    assert.equal(mesh.userData.overlay.source, mesh.geometry)
    assert.ok(mesh.userData.overlay.visible)
    assert.equal(mesh.material, materials.slabs)
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      assert.ok(Math.abs(uv.getX(i) - x - 6) < 1e-5)
      assert.ok(Math.abs(position.getY(i) - x * .25) < 1e-5)
      assert.ok(Math.abs(normal.getX(i) + 1 / Math.sqrt(17)) < 1e-5)
      assert.ok(Math.abs(normal.getY(i) - 4 / Math.sqrt(17)) < 1e-5)
      assert.ok(Math.abs(normal.getZ(i)) < 1e-5)
    }
  }
  assert.equal(scene.children.length, 2)
  layer.update(new Vector3(0, 2, 2), { ...work, preparing: true })
  for (const mesh of scene.children) {
    assert.deepEqual([...mesh.geometry.attributes.tileOpacity.array], [0, 1])
    assert.equal(mesh.userData.overlay.visible, false)
  }
  layer.reset()
  assert.equal(scene.children.length, 0)
})
