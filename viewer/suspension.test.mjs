import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { Raycaster, Vector3 } from 'three'
import { sampleRoute, withTrailDecks } from '../performance/walk.mjs'
import archive from '../performance/010-routes.json' with { type: 'json' }
import network from '../scene/geography/network.json' with { type: 'json' }
import { site } from '../scene/places/hennepin-avenue-bridge/recipe.mjs'
import { publish } from '../scene/engine/world.mjs'
import { readTile } from '../scene/engine/packet.js'
import { drawingFrames } from '../scene/engine/foundation.js'
import { tiledGeometry } from '../scene/tools/compiled.mjs'
import { crossingHeight, surveyDecks, walkways } from '../scene/geography/floors.js'
import { bend, grade, end, station, directions } from '../scene/geography/hennepin.js'
import { eyeHeight } from '../scene/geography/parkway.js'
import { constrain } from '../scene/navigation.js'

const scenes = new Map()

function crossing(width) {
  if (!scenes.has(width)) {
    const assets = new Map()
    const { tiles, sites } = publish((key, data) => assets.set('./' + key, data), [site], undefined, new Map(), width)
    const frames = drawingFrames(sites)
    const pages = []
    const floors = walkways()
    const holes = []
    for (const tile of tiles) {
      if (!tile.url) continue
      for (const part of readTile(gunzipSync(assets.get(tile.url)))) {
        pages.push(...part.pages)
        if (part.walks) {
          const placement = { ...frames.get(part.id), clip: tile.clip }
          floors.mount(part.walks, placement)
          holes.push(...part.walks.filter(walk => walk.opening))
        }
      }
    }
    scenes.set(width, { frames, tiles, pages, assets, floors, holes })
  }
  return scenes.get(width)
}

test('changing tile size preserves suspension fittings, casts and the cable reflection', () => {
  for (const width of [64, 128, 192]) {
    const { pages, tiles, holes } = crossing(width)
    assert.equal(pages.reduce((n, page) => n + page.count, 0), 29735)
    assert.equal(new Set(pages.map(page => page.surface)).size, 29)
    assert.ok(pages.every(page => page.sources.every(source => /^scene\/places\/hennepin-avenue-bridge\/.+\.mjs:\d+ /.test(source))))
    assert.ok(pages.filter(p => p.range).every(p => p.fixedRange))
    const faces = filter => pages.reduce((n, p) => n + (filter(p) ? p.triangles : 0), 0)
    assert.equal(faces(page => page.cast), 396780)
    assert.equal(faces(page => page.cast === 'both'), 17092)
    assert.equal(faces(page => page.reflect), 57000)
    assert.equal(faces(page => page.reflect === 'mirror'), 4 * 48 * 6 * 2)
    assert.equal(tiles.reduce((n, t) => n + t.shadows, 0), 396780 + 17092)
    assert.ok(holes.length >= 8)
    assert.ok(holes.every(({ bounds: [x, z, u, v] }) => Math.abs(x + u) === 45.3 && z >= -64.8 && v <= -47.5))
  }
})

test('the corrected sidewalk samples coincide with Hennepin paving and leave the river open', async () => {
  const catalog = crossing(128)
  const surface = await tiledGeometry(page => page.surface === 'deckConcrete', catalog)
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 1)
  const expected = withTrailDecks(archive)
  let changed = 0
  surveyDecks(catalog.tiles)
  for (const { name, deck, west, east } of network.crossings) {
    if (name !== 'Hennepin') continue
    for (const [part, lines] of [['', [deck]], [' west', west], [' east', east]]) {
      const label = name + ' ' + deck.way + part
      for (const [i, [x, y, z]] of sampleRoute(lines).entries()) {
        const height = expected[label].heights[i]
        if (height === archive[label].heights[i]) continue
        const support = crossingHeight(x, z, y + .1)
        assert.equal(height, Math.round((support + eyeHeight) * 1000))
        ray.ray.origin.set(x, support + .16, z)
        const [hit] = ray.intersectObjects(surface.children, false)
        assert.ok(hit && Math.abs(hit.point.y - support) < .002)
        assert.equal(crossingHeight(x, z, support - 1), -Infinity)
        changed++
      }
    }
  }
  assert.equal(changed, 26)
  surveyDecks([])
})

test('a walking visitor can descend each stair, cross both landings and return', () => {
  for (const width of [64, 128, 192]) {
    const { frames, tiles, floors } = crossing(width)
    surveyDecks(tiles.toReversed())
    const { frame } = frames.get(site.id)
    function walk(points) {
      const path = points.map(p => new Vector3(...p).applyMatrix4(frame))
      for (const route of [path, path.toReversed()]) {
        const point = route[0].clone(), last = new Vector3()
        point.y += eyeHeight
        for (let i = 1; i < route.length; i++) {
          const a = route[i - 1], b = route[i]
          const steps = Math.ceil(a.distanceTo(b) * 20)
          for (let k = 1; k <= steps; k++) {
            const goal = a.clone().lerp(b, (k - .5) / steps)
            last.copy(point)
            point.set(goal.x, last.y, goal.z)
            constrain(point, last, floors)
            assert.ok(Math.abs(point.y - goal.y - eyeHeight) <= .2, 'clearance at ' + goal.toArray())
            assert.ok(Math.abs(last.y - point.y) < .21)
            assert.equal(point.x, goal.x)
            assert.equal(point.z, goal.z)
          }
        }
      }
    }
    for (const side of directions) {
      walk(Array.from({ length: 42 }, (_, i) => {
        const z = station(i - 4)
        return [side * 18.12 + bend(z), grade(z), z]
      }))
      walk([[-37.65, 2.54], [-41.62, 4.02], [-43.14, 4.02], [-47.5, 5.62],
        [-50.7, 5.62], [-56.7, 7.45], [-58.1, 7.45], [-64.8, 10.04]].map(([z, y]) => [side * 22.65, y, z]))
      const head = [26.54 * side, grade(end), end + 5.01]
      const step = ([x, y, z], dir, d, h = y) => [x + side * d / Math.SQRT2, h, z + dir * d / Math.SQRT2]
      const a = step(head, 1, 7.05, 9.46), b = step(a, -1, 8.63, 6.66)
      walk([[side * 18, grade(end + 4) + .1, end + 4], [side * 23, grade(end), end + 4],
        [side * 25.6, grade(end), end + 4.07], head, step(head, 1, 1.76, 10.4), step(head, 1, 3.44, 10.4),
        step(a, 1, -2.1), a, step(a, -1, 2.1), step(b, -1, -2.1), b, step(b, -side, 2.1),
        step(b, -side, 6.74, side > 0 ? 3.63 : 3.71)])
    }
    surveyDecks([])
  }
})
