import { islandDeck } from '../scene/geography/paving.js'
import { site as timberBridge } from '../scene/places/boom-island-bridge/recipe.mjs'
import { site as ironBridge } from '../scene/places/merriam-street-bridge/recipe.mjs'
import { readSheets } from '../scene/engine/surfaces.js'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import { publish } from '../scene/engine/world.mjs'
import { site as landing } from '../scene/places/bohemian-landing/recipe.mjs'
import { flatsGrid, dockLevel, lip } from '../scene/geography/bohemian-flats.js'
import { floorGrid } from '../scene/geography/floors.js'
import { author } from '../scene/engine/author.mjs'
import { strips } from '../scene/geography/lines.js'
import crowns from '../scene/geography/crowns.json' with { type: 'json' }

test('park structures have finite profiles, including the lantern and pier', async () => {
  for (const id of ['halls-lighthouse', 'boom-marina', 'boom-playground', 'boom-shelters']) {
    const { site } = await import('../scene/places/' + id + '/recipe.mjs')
    const { primitives } = author(site.recipe, site)
    assert.ok(primitives.length > 0)
    for (const { data, bounds, source } of primitives) {
      assert.ok(data.every(Number.isFinite) && bounds.every(Number.isFinite))
      assert.ok(source.startsWith('scene/places/' + id + '/recipe.mjs:'))
    }
    if (id === 'halls-lighthouse') assert.ok(primitives.filter(p => p.layout.surface === 'profile').length > 50)
    if (id === 'boom-marina') assert.ok(primitives.filter(p => p.layout.range === 151).length > 100)
  }
})

test('the promenade keeps the four cage bars, glow, base and pool together at each named lamp', async () => {
  const { site } = await import('../scene/places/boom-promenade/recipe.mjs')
  const { primitives, marks } = author(site.recipe, site)
  const posts = new Map()
  for (const piece of primitives.filter(p => p.layout.range === 365)) {
    assert.match(piece.source, /^scene\/places\/boom-promenade\/recipe\.mjs:\d+ · alongPath$/)
    if (!posts.has(piece.source)) posts.set(piece.source, [])
    posts.get(piece.source).push(piece.data)
  }
  const pools = marks.filter(([, kind]) => kind === 'pool')
  assert.equal(posts.size, 5)
  assert.equal(posts.size, pools.length)
  for (const parts of posts.values()) {
    assert.equal(parts.length, 14)
    const [pane] = parts.filter(piece => piece[19] > 6)
    const x = pane[12] + site.origin[0], z = pane[14] + site.origin[1]
    assert.ok(pools.some(([, , u, v]) => Math.hypot(x - u, z - v) < .0001))
    assert.equal(parts.filter(part => Math.abs(part[13] - pane[13]) < .001).length, 5)
  }
})

test('all four Bohemian Flats gangways connect the floating dock to the upper walk in a tiled index', () => {
  const { tiles } = publish(() => {}, [landing])
  const index = floorGrid()
  for (const tile of tiles) for (const strip of tile.decks ?? []) index.add(strip)
  const height = (x, z) => index.height(...flatsGrid.forward(x, z), 0)
  for (const station of [-37.46, -9.854, 4.513, 36.826]) {
    assert.ok(Math.abs(height(station, -1) - dockLevel) < .00001)
    for (let step = 0; step <= 20; step++) {
      const t = step / 20
      const expected = dockLevel + t * (lip - dockLevel)
      const actual = height(station, -.132 + 2.831 * t)
      assert.ok(Math.abs(actual - expected) < .00001)
    }
    assert.ok(Math.abs(height(station, 3.18) - lip) < .00001)
  }
})

test('additional centerlines are finite at both ends and the canopy preserves survey heights', () => {
  let count = 0
  strips((kind, half, line, bridge, extra) => {
    if (!extra) return
    assert.ok(line.length > 1 && !bridge && half > 0)
    for (const { x, z, station } of line) assert.ok([x, z, station].every(Number.isFinite))
    count++
  })
  assert.ok(count > 500)
  assert.ok(crowns.length > 500)
  for (const [x, z, h] of crowns) assert.ok([x, z, h].every(Number.isFinite) && h > 0 && h < 32)
})

test('both island decks stay inside the bridge shadow atlas', () => {
  const trusses = []
  strips((kind, half, line, span) => {
    if (!span || (kind !== 0 && kind !== 8)) return
    const boom = kind === 8
    const { half: width } = islandDeck(boom)
    assert.ok(width > half && width < 8)
    assert.equal(line.length, 2)
    const [a, b] = line
    assert.ok(b.station < 80 && b.station > 50)
    const site = boom ? timberBridge : ironBridge
    assert.deepEqual(site.origin, [a.x, a.z])
    const { primitives } = author(site.recipe, site)
    assert.ok(primitives.filter(p => p.layout.range === 145).length > 500)
    const projection = primitives.find(p => p.layout.surface === 'paving').layout.projection
    assert.equal(projection.row, boom ? 0 : 1)
    const [dx, dz, strokes] = JSON.parse(projection.data)
    assert.ok(Math.abs(Math.hypot(dx, dz) - 1) < 1e-6)
    assert.equal(strokes.length / 7, boom ? 642 : 1300)
    let top = 0
    for (let i = 0; i < strokes.length; i += 7) {
      const [t, u, h, d, v, k, w] = strokes.slice(i, i + 7)
      assert.ok([t, u, h, d, v, k, w].every(Number.isFinite) && w > 0)
      top = Math.max(top, h, k)
      assert.ok(Math.abs(u) < 8 && Math.abs(v) < 8 && Math.max(h, k) < 12)
    }
    assert.ok(top >= 9)
    trusses.push(boom)
  })
  assert.deepEqual(trusses.sort(), [false, true])
})

test('each cut of the truss decks receives the complete outline without needing a neighbor', () => {
  const sources = [timberBridge, ironBridge]
  const shadows = new Map()
  for (const width of [64, 128, 192]) {
    const assets = new Map()
    const pieces = [0, 0]
    const { tiles } = publish((key, data) => assets.set('./' + key, data), sources, undefined, undefined, width)
    for (const tile of tiles.toReversed()) {
      assert.equal(tile.land, undefined)
      if (!tile.sheets) continue
      const bed = readSheets(tile.sheets, gunzipSync(assets.get(tile.sheets.url)))
      for (const { page } of bed.rows) {
        assert.equal(page.surface, 'paving')
        for (const owner of new Set(page.owners)) {
          const row = sources.findIndex(site => site.id === owner)
          const projection = bed.projections.find(p => p.row === row && p.surface === page.surface)
          assert.ok(projection)
          if (shadows.has(row)) assert.equal(projection.data, shadows.get(row))
          else shadows.set(row, projection.data)
          pieces[row]++
        }
      }
      bed.dispose()
    }
    assert.ok(pieces.every(count => count > 0))
    if (width <= 128) assert.ok(pieces.every(count => count > 1))
  }
})
