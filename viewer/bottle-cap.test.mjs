import { focusIndex, focusPlane } from '../scene/engine/space.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { Box3, MeshStandardMaterial, Raycaster, Scene, Vector3 } from 'three'
import { publish } from '../scene/engine/world.mjs'
import { readTile } from '../scene/engine/packet.js'
import { drawingFrames } from '../scene/engine/foundation.js'
import { readShape, drawShape, showShape, shapeSource, scaleReflection } from '../scene/engine/shapes.js'
import { mirrorDetail } from '../scene/engine/mirror.js'
import { environment } from '../scene/environment/calendar.js'
import { site } from '../scene/places/grain-belt-sign/recipe.mjs'
import { illumination } from '../scene/library/porcelain/projection.js'
import { formedShape } from '../scene/library/porcelain/forms.js'

function compile(width) {
  const files = new Map()
  const output = publish((name, data) => files.set('./' + name, data), [site], undefined, new Map(), width)
  const get = url => gunzipSync(files.get(url))
  const [tile] = output.tiles
  const [part] = readTile(get(tile.url))
  const { frame } = drawingFrames(output.sites).get(site.id)
  return { ...output, tile, get, frame, pages: part.pages }
}

const standard = compile(128)

test('a sign and its silhouette have one anchor at each grid size', () => {
  for (const { tiles, tile, distant, pages } of [standard, compile(64), compile(192)]) {
    assert.equal(tiles.length, 1)
    assert.equal(distant.length, 1)
    assert.ok(tile.bounds[0] < 0 && tile.bounds[2] < 0)
    assert.equal(pages.reduce((n, page) => n + page.count, 0), 3645)
    assert.equal(pages.reduce((n, page) => n + page.triangles, 0), 258320)
    assert.ok(pages.every(p => p.sources.every(s => /^scene\/places\/grain-belt-sign\/.+\.mjs:\d+ /.test(s))))
    assert.equal(tile.draws, pages.filter(p => !p.tier).length)
    assert.equal(tile.shadows, pages.reduce((n, p) =>
      n + p.triangles * (Number(Boolean(p.cast)) + Number(Boolean(p.selfShadow && !p.tier))), 0))
    const photo = pages.find(p => p.projector)
    assert.equal(photo.projector.resolution, 1792)
    assert.ok(photo.textureBytes > 37 * 1024 ** 2)
    assert.ok(tile.baseMemory >= photo.textureBytes + photo.modelBytes)
  }
})

test('pressing each pattern again preserves its measured bounds and vertex channels', () => {
  for (const page of standard.pages.filter(p => p.form)) {
    const shape = formedShape(page.form)
    const triangles = (shape.index?.count ?? shape.attributes.position.count) / 3
    assert.equal(triangles, page.faces)
    assert.equal(page.triangles, triangles * page.count)
    shape.computeBoundingBox()
    assert.deepEqual([...shape.boundingBox.min, ...shape.boundingBox.max], page.unit)
    if (page.form.sheet) assert.equal(shape.attributes.uv2.count, shape.attributes.position.count)
    if (page.form.circuit) assert.equal(shape.attributes.uv1.count, shape.attributes.position.count)
    for (const field of Object.values(shape.attributes)) assert.ok(field.array.every(Number.isFinite))
  }
})

test('the two circuits, porcelain and direct socket shadows retain the reference texture samples', () => {
  const { pages, frame } = standard
  const lamps = pages.find(p => p.form?.lamps).form.lamps
  assert.equal(lamps.length, 1044)
  const profile = pages.find(p => p.projector).projector
  const { sheet, spill, mask } = illumination(pages, profile, frame, environment.light)
  const hashes = [sheet, ...spill, mask].map(map => createHash('sha256').update(map.image.data).digest('hex').slice(0, 16))
  assert.deepEqual(hashes, ['d1eea64591457d2b', '0d46a948a537a308', 'a5fc30d82c08b17a', 'faef5ab62c0047c3'])
})

test('coarser bulbs share fades and release their reflection registration', () => {
  const { pages, get, tile, frame } = standard
  const page = pages.find(p => p.form?.kind === 'globe')
  const geo = readShape(page, page.data ?? get(page.url))
  const glass = new MeshStandardMaterial()
  glass.userData.keepLights = glass.userData.tileFade = true
  const mesh = drawShape(page, geo, glass)
  const { mirror, proxy } = geo.userData
  const compact = formedShape(page.form, true)
  assert.equal(compact.index.count, 75)
  assert.ok(mirror.index.count < compact.index.count && compact.index.count < geo.index.count)
  assert.equal(page.count, 1044)
  assert.equal(pages.find(p => p.form?.kind === 'socket').count, page.count)
  const scene = new Scene()
  scaleReflection(mesh, mirrorDetail(scene), frame)
  const center = new Box3().setFromObject(mesh).getCenter(new Vector3())
  mesh.userData.filterReflection(center, 760, 900)
  assert.equal(mesh.geometry, geo)
  const point = new Vector3().fromArray(mesh.instanceMatrix.array, 12)
  const ray = new Raycaster(point.clone().add(new Vector3(0, 0, .25)), new Vector3(0, 0, -1))
  ray.layers.enableAll()
  const [hit] = ray.intersectObject(mesh)
  assert.equal(hit.instanceId, 0)
  const info = shapeSource(page, hit, { site: site.id, tile: tile.key })
  assert.match(info.source, /grain-belt-sign\/lettering\.mjs:\d+/)
  assert.equal(info.site, site.id)
  const far = center.clone().add(new Vector3(0, 0, 200))
  mesh.userData.filterReflection(far, 760, 900)
  assert.equal(mesh.geometry, proxy)
  showShape(mesh, .5)
  assert.equal(geo.attributes.tileOpacity.getY(0), .5)
  scene.userData.coarseWater(far, 150)
  assert.equal(mesh.geometry, mirror)
  assert.equal(mirror.attributes.tileOpacity.getY(0), .5)
  scene.userData.restoreDetail()
  assert.equal(mesh.geometry, proxy)
  mesh.userData.retire()
  scene.userData.coarseWater(far, 150)
  assert.equal(mesh.geometry, proxy)
  let released = 0
  for (const shape of [proxy, mirror]) shape.addEventListener('dispose', () => released++)
  geo.dispose()
  assert.equal(released, 2)
})

test('close inspection follows the metalwork without changing depth on the bank', () => {
  const region = focusIndex(standard.sites)(new Vector3(1, 25, 3))[0]
  const near = (x, y, z) => focusPlane(region, new Vector3(x, y, z).applyMatrix4(standard.frame))
  assert.equal(near(.8, 26, .7), .085)
  assert.equal(near(0, 18, -3.9), .085)
  assert.equal(near(0, 7, 0), .64)
  assert.equal(near(0, 25, 35), .64)
  assert.ok(near(0, 10, 0) > .085 && near(0, 10, 0) < .64)
  const broken = { ...site, closeArea: [0, 2, 0, 8, 1, 8] }
  assert.throws(() => publish(() => {}, [broken]), /Invalid focus volume/)
})
