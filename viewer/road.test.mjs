import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { author } from '../scene/engine/author.mjs'
import { publish } from '../scene/engine/world.mjs'
import { readSheets } from '../scene/engine/surfaces.js'
import { site as east } from '../scene/places/east-hennepin-and-first/recipe.mjs'
import { site as west } from '../scene/places/hennepin-at-first-street/recipe.mjs'
import { closeDeck, crossingHeight, surveyDecks } from '../scene/geography/floors.js'
import { roadway, island, downtown, avenueFloor } from '../scene/geography/hennepin-approaches.js'
import { grade, origin, skew, bend } from '../scene/geography/hennepin.js'

test('each carriageway reaches the crown and both approaches on the paved profile', () => {
  for (const side of [-1, 1]) {
    for (const [z, x, y, otherX, otherY] of [...island, ...downtown]) {
      const p = roadway(side, z)
      assert.ok(Math.abs(p.x - (side < 0 ? x : otherX)) < .04)
      assert.ok(Math.abs(p.y - (side < 0 ? y : otherY)) < .01)
    }
    for (const offset of [-4.29, -0.62, 3.36])
      for (let z = -51; z <= 260; z += .5) {
        const p = roadway(side, z, undefined, offset)
        const along = (p.x - origin) * Math.sin(skew) + z * Math.cos(skew)
        const across = (p.x - origin) * Math.cos(skew) - z * Math.sin(skew) - bend(along)
        assert.ok(Math.abs(across - side * (8.98 + offset)) < .001)
        assert.ok(Math.abs(p.y - grade(along) + .2355) < .001)
      }
  }
})

test('the abutments catch low flight while the two river channels stay open', () => {
  for (const side of [-1, 1]) {
    for (const z of [-350, -145, -85, 263, 310]) {
      const p = roadway(side, z)
      assert.equal(avenueFloor(p.x, z), p.y)
    }
    for (const z of [-250, -5, 95, 207]) {
      const p = roadway(side, z)
      assert.equal(avenueFloor(p.x, z), -Infinity)
    }
  }
})

test('the approaches share one surface, including the wheel tracks and every lamp pool across a cut', () => {
  const islandRoad = author(east.recipe, east).primitives
  const heads = islandRoad.filter(p => p.layout.surface === 'lampPlate')
  assert.equal(heads.length, 9)
  assert.equal(islandRoad.filter(p => p.layout.instance).length, 490)
  const panels = islandRoad.filter(p => p.layout.surface === 'avenue')
  assert.equal(panels.reduce((n, p) => n + p.index.length / 3, 0), 576)
  const city = author(west.recipe, west).primitives
  assert.equal(city.reduce((n, p) => n + p.index.length / 3, 0), 1226)
  for (const width of [64, 128, 192]) {
    const assets = new Map()
    const { tiles } = publish((name, bytes) => assets.set('./' + name, bytes), [east, west], undefined, undefined, width)
    const owners = new Set()
    let north = 0, south = 0
    for (const { sheets } of tiles) {
      if (!sheets) continue
      const unit = readSheets(sheets, gunzipSync(assets.get(sheets.url)))
      assert.equal(unit.rows.length, 1)
      const [{ shape, page }] = unit.rows
      assert.ok(page.reflect && !page.cast)
      assert.equal(page.surface, 'avenue')
      for (const [i, id] of page.owners.entries()) {
        owners.add(id)
        assert.ok(page.sources[i].startsWith('scene/places/' + id + '/recipe.mjs:'))
      }
      const { position, uv, lateral } = shape.attributes
      for (let i = 0; i < position.count; i++) {
        assert.ok(Math.abs(uv.getX(i) - position.getX(i) * .179) < .00002)
        assert.ok(Math.abs(uv.getY(i) - position.getZ(i) * .179) < .00002)
        assert.ok(Number.isFinite(lateral.getX(i)))
      }
      if (page.owners.includes(east.id)) {
        north++
        const [{ data }] = unit.projections
        assert.equal(data.length, 22)
        for (const [j, p] of heads.entries()) {
          assert.ok(Math.abs(p.data[12] + east.origin[0] - data[j * 2]) < .00002)
          assert.ok(Math.abs(p.data[14] + east.origin[1] - data[j * 2 + 1]) < .00002)
        }
        assert.deepEqual(data.slice(-4), [57.03, -43.79, 63.98, -43.79])
      } else south++
      unit.dispose()
    }
    assert.deepEqual(owners, new Set([east.id, west.id]))
    assert.ok(north > 1 && south > 1)
  }
})

test('the east channel carries the two separate carriageways above open water', () => {
  for (const width of [64, 128, 192]) {
    const { tiles } = publish(() => {}, [east, west], undefined, undefined, width)
    surveyDecks(tiles.toReversed())
    for (let z = -324.9; z < -193; z += .25) {
      for (const side of [-1, 1]) {
        const offsets = z < -320 ? [0] : [-7.65, -5.6, 0, 4, 8.3, 11.27]
        for (const offset of offsets) {
          const { x, y } = roadway(side, z, undefined, offset)
          const surface = y + (Math.abs(offset) > 6.9 ? .195 : 0)
          assert.ok(Math.abs(crossingHeight(x, z, surface + 1.64) - surface) < 1e-5)
          assert.equal(crossingHeight(x, z, surface - 2), -Infinity)
          assert.equal(closeDeck(x, z, surface + 1.64), -Infinity)
        }
      }
    }
    assert.equal(crossingHeight(56, -242, 15), -Infinity)
    for (const side of [-1, 1]) {
      for (const offset of [-7.74, -8.8]) {
        for (let z = -192.99; z < -52; z += .5) {
          const { x, y } = roadway(side, z, undefined, offset)
          assert.ok(Math.abs(crossingHeight(x, z, y + 1.64) - y - .195) < 1e-5)
        }
      }
      for (const z of [-163, -108, -62, 269, 286.5, 320, 353, 384, 432, 506]) {
        const { x, y } = roadway(side, z, undefined, 9.22)
        assert.equal(avenueFloor(x, z), y + .19)
        assert.equal(crossingHeight(x, z, y + 1.64), -Infinity)
      }
    }
    surveyDecks([])
  }
})
