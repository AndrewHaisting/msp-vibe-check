import { gunzipSync } from 'node:zlib'
import { readTile } from '../scene/engine/packet.js'
import { readShape } from '../scene/engine/shapes.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, MeshBasicMaterial, Object3D, Raycaster, Vector3 } from 'three'
import { author } from '../scene/engine/author.mjs'
import { publish } from '../scene/engine/world.mjs'
import { residentTiles } from '../scene/engine/resident.js'
import { track } from '../scene/library/track.mjs'
import { crossingHeight, surveyDecks } from '../scene/geography/floors.js'
import { approachLevel, eastEnd, onCampus, roadway, trainAt, transitEnd, transitLane, universityFrame, walk, westEnd } from '../scene/geography/campus.js'
import { site } from '../scene/places/washington-avenue-bridge/recipe.mjs'
import { greenLine } from '../scene/places/washington-avenue-bridge/green-line.mjs'

const heading = Math.atan2(universityFrame[2], universityFrame[3])

function expected(train, seconds, car) {
  const s = ((seconds * 13.61 + 538) % 961) - 536 + car * 28.84
  const t = trainAt(s)
  train.visible = t > transitEnd - 16 && t < westEnd + 59
  if (!train.visible) return
  const a = trainAt(s - 9.19), b = trainAt(s + 9.19)
  const l = transitLane(-2.55, a), r = transitLane(-2.55, b)
  train.rotation.set(0, heading, 0)
  train.rotateY(Math.atan2(r - l, b - a))
  train.rotateX(Math.atan2(approachLevel(a) - approachLevel(b), Math.hypot(r - l, b - a)))
  train.position.fromArray(onCampus((l + r) * .5, (a + b) * .5, (approachLevel(a) + approachLevel(b)) * .5))
}

function consist(width) {
  const { tiles, sites } = publish(() => {}, [{ ...site, recipe: group => group('skin', greenLine) }], undefined, undefined, width)
  const fleet = residentTiles(tiles, sites)
  const parent = new Group()
  fleet.mount(parent, { vehicle: new MeshBasicMaterial() })
  return { fleet, parent, cars: parent.children }
}

test('all three cars share one tile model even with a seam through the wheels', t => {
  for (const width of [64, 128, 192, universityFrame[0] / 18]) {
    const { fleet, cars } = consist(width)
    assert.equal(fleet.active.size, 1)
    assert.equal(fleet.cost.draws, 3)
    assert.equal(fleet.cost.shadows, 0)
    assert.equal(fleet.cost.memory, 94 * 23 * 4 + 24 * 8 * 4 + 36 * 2)
    for (const car of cars) {
      assert.equal(car.geometry, cars[0].geometry)
      assert.equal(car.count, 94)
      assert.ok(car.userData.source.page.sources.every(path => /green-line\.mjs:\d+ /.test(path)))
    }
    if (width !== 128) continue
    let distance = 0, angle = 0
    const reference = new Object3D()
    for (let i = 0; i <= 9610; i++) {
      const seconds = (i / 10) / 13.61
      fleet.update(seconds)
      for (let j = 0; j < cars.length; j++) {
        expected(reference, seconds, j - 1)
        assert.equal(cars[j].visible, reference.visible)
        if (!reference.visible) continue
        distance = Math.max(distance, cars[j].position.distanceTo(reference.position))
        angle = Math.max(angle, cars[j].quaternion.angleTo(reference.quaternion))
      }
    }
    t.diagnostic(JSON.stringify({ distance, angle }))
    assert.ok(distance < .00002 && angle < .000003)
  }
})

test('the inspector respects the cut at the west portal', () => {
  const { parent, fleet } = consist(128)
  const point = (u, t) => new Vector3().fromArray(onCampus(u, t, approachLevel(t) + 2.25))
  const end = westEnd + 43
  fleet.update((end - 2) / 13.61)
  parent.updateMatrixWorld()
  for (const z of [end - 1, end + 1]) {
    const eye = point(-8, z)
    const ray = new Raycaster(eye, point(-2.55, z).sub(eye).normalize())
    const hits = []
    fleet.inspect(ray, hits)
    assert.equal(hits.length > 0, z < end)
  }
})

test('deck levels remain separate at every metre of the crossing', () => {
  const { tiles } = publish(() => {}, [site])
  surveyDecks(tiles)
  try {
    for (let t = eastEnd; t <= westEnd; t++) for (const u of [-8, 0, 8]) {
      const [x, , z] = onCampus(u, t)
      for (const y of [walk(t), roadway(t)]) assert.ok(Math.abs(crossingHeight(x, z, y) - y) < .001)
    }
  } finally {
    surveyDecks([])
  }
})

test('glazing and paintings retain the side openings along the whole hall', () => {
  const { primitives, decks } = author(site.recipe, site)
  const panes = primitives.filter(item => item.layout.surface === 'glazing')
  const signs = primitives.filter(item => item.layout.image)
  const art = signs.filter(item => item.layout.image.key.startsWith('paint'))
  assert.equal(decks.length, 13)
  assert.equal(panes.length, 136)
  assert.equal(panes.filter(p => p.bounds[5] - p.bounds[2] < 3).length, 18)
  assert.equal(signs.length, 1272)
  assert.ok(art.every(p => p.layout.image.commands.length && p.layout.whole))
  assert.equal(new Set(art.map(p => p.layout.image.key)).size, 172)
})

test('bad station ranges and broken coordinates are rejected at compile time', () => {
  const config = { period: 300, start: -100, speed: 7, base: 4, clip: [-80, 100] }
  assert.throws(() => track(s => [0, 0, s], { ...config, breaks: [2, -1] }), /Invalid track segment/)
  assert.throws(() => track(s => [NaN, 0, s], config), /Invalid track segment/)
  assert.throws(() => track(s => [0, 0, s], { ...config, speed: 0 }), /Invalid track dimensions/)
})

test('a panel shared across the crossing has one drawing and keeps its survey coordinates', () => {
  const outputs = new Map()
  const { tiles } = publish((name, bytes) => outputs.set('./' + name, bytes), [site])
  const books = new Map()
  const { primitives } = author(site.recipe, site)
  const positions = new Set(primitives.filter(p => p.layout.image).map(p => p.layout.survey.join()))
  let faces = 0, count = 0, largest = 0
  for (const tile of tiles) {
    largest = Math.max(largest, tile.baseMemory)
    for (const { pages } of readTile(gunzipSync(outputs.get(tile.url)))) for (const page of pages) {
      if (page.surface !== 'print') continue
      assert.equal(page.ink.type, 'ink')
      const { url } = page.ink
      if (!books.has(url)) books.set(url, JSON.parse(gunzipSync(outputs.get(url))))
      const data = page.data ?? gunzipSync(outputs.get(page.url))
      const { surveyAt } = readShape(page, data).attributes
      for (let i = 0; i < surveyAt.count; i += 4) {
        const corners = []
        for (let j = i; j < i + 4; j++) corners.push(surveyAt.getX(j), surveyAt.getY(j), surveyAt.getZ(j))
        assert.ok(positions.delete(corners.join()))
      }
      faces += page.triangles
      count++
    }
  }
  assert.ok(count > books.size)
  const drawn = [...books.values()].flatMap(book => book.blocks.map(b => b.key))
  assert.equal(drawn.filter(k => k.startsWith('paint')).length, 172)
  assert.equal(new Set(drawn).size, drawn.length)
  assert.equal(positions.size, 0)
  assert.equal(faces, 2544)
  assert.ok(largest < 4 * 1024 ** 2)
})
