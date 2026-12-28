import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { sampleRoute, withTrailDecks } from '../performance/walk.mjs'
import archive from '../performance/010-routes.json' with { type: 'json' }
import network from '../scene/geography/network.json' with { type: 'json' }
import { tiledGeometry } from '../scene/tools/compiled.mjs'
import { publish } from '../scene/engine/world.mjs'
import { closeDeck, crossingHeight, surveyDecks, walkways } from '../scene/geography/floors.js'
import { pavement } from '../scene/geography/paving.js'
import { eyeHeight } from '../scene/geography/parkway.js'
import { constrain, flightFloor } from '../scene/navigation.js'

const names = [
  'camden-west-bank', 'boom-island-bridge', 'merriam-street-bridge', 'fifth-street-rise',
  'fourteenth-avenue-se', 'east-river-bend', 'franklin-east-bank', 'east-gorge-bend', 'east-parkway-south',
]
const sites = await Promise.all(names.map(async name => (await import('../scene/places/' + name + '/recipe.mjs')).site))
const routes = []
pavement((a, b, kind, r, w, x, z, bridge) => {
  if (!bridge) return
  if (!a.station) routes.push({ kind, line: [a] })
  routes.at(-1).line.push(b)
})

test('the nine elevated paths support a level camera in both directions', () => {
  assert.equal(routes.length, 9)
  const floors = walkways()
  const p = new Vector3(), previous = new Vector3()
  for (const width of [64, 128, 192]) {
    const { tiles } = publish(() => {}, sites, undefined, undefined, width)
    surveyDecks(tiles.toReversed())
    for (const { line, kind } of routes) {
      for (const lateral of kind === 13 ? [0, -5.98, 5.98] : [0]) {
        const points = []
        const lift = lateral ? .159 : .013 + kind * .0026
        for (let i = 1; i < line.length; i++) {
          const a = line[i - 1], b = line[i]
          const dx = b.x - a.x, dz = b.z - a.z
          const distance = Math.hypot(dx, dz), count = Math.ceil(distance * 10)
          for (let j = i === 1 ? 0 : 1; j <= count; j++) {
            const t = j / count
            const x = a.x + dx * t - lateral * dz / distance
            const z = a.z + dz * t + lateral * dx / distance
            const fraction = lateral ? t : (distance * t + a.cap) / (distance + a.cap + b.cap)
            const y = a.y + fraction * (b.y - a.y) + lift
            assert.ok(Math.abs(crossingHeight(x, z, y) - y) < .005, 'deck at ' + [x, y, z])
            assert.equal(crossingHeight(x, z, y - 1), -Infinity)
            assert.equal(closeDeck(x, z, y), -Infinity)
            points.push([x, Math.max(y + eyeHeight, flightFloor(x, z)), z])
          }
        }
        for (const path of [points, points.toReversed()]) {
          p.fromArray(path[0])
          for (const [x, y, z] of path) {
            previous.copy(p)
            p.set(x, p.y, z)
            constrain(p, previous, floors)
            assert.ok(Math.abs(p.y - y) < .005, 'expected ' + y + ' at ' + p.toArray())
          }
        }
      }
    }
    assert.ok(Math.abs(crossingHeight(-498.342, -135.25, 2.45) - 2.484) < .003)
    surveyDecks([])
  }
})

test('each recorded change in walking height lands on the compiled crossing or approach', async () => {
  const assets = new Map()
  const catalog = publish((key, data) => assets.set('./' + key, data), sites)
  surveyDecks(catalog.tiles)
  const frames = new Map(catalog.sites.map(site => [site.id, site]))
  const surface = await tiledGeometry(page => ['paving', 'section'].includes(page.surface), { ...catalog, frames, assets })
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 1.4)
  const updated = withTrailDecks(archive)
  let count = 0
  for (const bank of ['west', 'east']) {
    const original = archive[bank].heights
    for (const [i, [x, y, z]] of sampleRoute(network[bank]).entries()) {
      const deck = crossingHeight(x, z, y + .1)
      const height = Math.max(original[i], Math.round((deck + eyeHeight) * 1000))
      assert.equal(updated[bank].heights[i], height, bank + ' sample ' + i)
      if (height === original[i]) continue
      count++
      ray.ray.origin.set(x, deck + .4, z)
      const [hit] = ray.intersectObjects(surface.children, false)
      assert.ok(hit && Math.abs(hit.point.y - deck) < .001, bank + ' ray at ' + [x, y, z])
    }
  }
  assert.equal(count, 490)
  surveyDecks([])
})
