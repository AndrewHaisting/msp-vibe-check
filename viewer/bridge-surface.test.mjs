import { Triangle } from 'three'
import { divide } from '../scene/engine/grid.mjs'
import { site as stone } from '../scene/places/stone-arch/recipe.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { author } from '../scene/engine/author.mjs'
import { site as third } from '../scene/places/third-avenue-bridge/recipe.mjs'
import { alignment, row, axes, start, end } from '../scene/places/third-avenue-bridge/alignment.mjs'
import { nineAt } from '../scene/geography/nine.js'
import { tenthPath } from '../scene/geography/tenth.js'
import { site as nine } from '../scene/places/bridge-number-nine/recipe.mjs'
import { site as tenth } from '../scene/places/tenth-avenue-bridge/recipe.mjs'
import { publish } from '../scene/engine/world.mjs'
import { readTile } from '../scene/engine/packet.js'
import { readSheets } from '../scene/engine/surfaces.js'
import { crossingHeight, surveyDecks } from '../scene/geography/floors.js'
import { bluffWest, bluffEast, bluffPoint } from '../scene/geography/interstate-35w.js'
import { site as tunnel } from '../scene/places/bluff-street-tunnel/recipe.mjs'
import { graco, passage, plymouth, rice } from '../scene/geography/plymouth.js'
import { site } from '../scene/places/plymouth-avenue-bridge/recipe.mjs'

test('both entrances reuse the Stone Arch drawings while the faces stay on their own tiles', () => {
  const files = new Map(), ink = new Map()
  const { tiles } = publish((name, data) => files.set('./' + name, data), [stone])
  let panels = 0
  for (const tile of tiles) {
    if (!tile.url) continue
    for (const { pages } of readTile(gunzipSync(files.get(tile.url)))) {
      for (const page of pages) {
        if (page.surface !== 'print') continue
        assert.equal(page.ink.type, 'ink')
        assert.ok(!page.book)
        const { url, memory } = page.ink
        if (!ink.has(url)) ink.set(url, { tiles: new Set(), memory, ...JSON.parse(gunzipSync(files.get(url))) })
        ink.get(url).tiles.add(tile.key)
        panels += page.triangles / 2
      }
    }
  }
  assert.equal(panels, 29)
  const books = [...ink.values()]
  const keys = books.flatMap(book => book.blocks.map(b => b.key))
  assert.ok(books.every(book => book.tiles.size > 1))
  assert.equal(new Set(keys).size, 8)
  assert.equal(keys.length, 8)
  assert.ok(books.reduce((total, book) => total + book.memory, 0) < 3 * 1024 ** 2)
})

test('Stone Arch keeps twenty-one pairs of keystones and continuous walkable paving over the Warren span', () => {
  const { primitives, decks } = author(stone.recipe, stone)
  const masonry = primitives.filter(p => p.layout.surface === 'ashlar')
  const keys = masonry.filter(p => p.data[8] === 2 && p.data[6] > 1.2 && p.data[4] === 0)
  assert.equal(keys.length, 42)
  assert.ok(keys.every(p => p.layout.whole && p.index.length === 30))
  assert.ok(masonry.every(p => p.layout.cast && p.layout.reflect && /stone-arch\/spans.mjs:\d+/.test(p.source)))
  const prints = primitives.filter(p => p.layout.image)
  const plaques = prints.filter(p => p.layout.image.key === 'civil-landmark')
  assert.equal(plaques.length, 2)
  for (const plaque of plaques) {
    assert.match(plaque.source, /stone-arch\/signs.mjs:\d+/)
    const words = plaque.layout.image.commands.flat()
    assert.ok(words.includes('CIVIL ENGINEERING LANDMARK'))
    assert.ok(words.includes('ASCE'))
  }
  assert.equal(prints.filter(p => p.layout.image.key === 'viaduct-date').length, 3)
  const face = new Triangle()
  function area(rows) {
    let total = 0
    for (const { data, index, layout } of rows) {
      for (let i = 0; i < index.length; i += 3) {
        face.a.fromArray(data, index[i] * layout.stride)
        face.b.fromArray(data, index[i + 1] * layout.stride)
        face.c.fromArray(data, index[i + 2] * layout.stride)
        total += face.getArea()
      }
    }
    return total
  }
  const whole = area(masonry)
  assert.ok(whole > 15000)
  assert.equal(decks.length, 1)
  for (const width of [64, 128, 192]) {
    const tiles = [...divide(stone, { parts: [], placements: [], lettering: [], primitives: masonry, decks }, width).values()]
    const pieces = tiles.flatMap(t => t.primitives)
    assert.ok(pieces.length > masonry.length)
    assert.ok(Math.abs(whole - area(pieces)) < .01)
    surveyDecks(tiles)
    try {
      for (const [i, sides] of decks[0].entries()) {
        const next = decks[0][i + 1]
        if (!next) continue
        for (const side of [0, 1]) {
          for (let j = 0; j <= 4; j++) {
            const [x, y, z] = sides[side].map((a, k) => a + (next[side][k] - a) * j / 4)
            assert.ok(Math.abs(crossingHeight(x, z, y) - y) < .00001)
            assert.equal(crossingHeight(x, z, y - 3), -Infinity)
          }
        }
      }
    } finally {
      surveyDecks([])
    }
  }
})

test('Third Avenue keeps its panel pattern and the six walks outside the parapet line', () => {
  const { primitives, decks } = author(third.recipe, third)
  assert.equal(decks.length, 7)
  const grilles = primitives.filter(p => p.layout.surface === 'aluminum')
  assert.equal(grilles.reduce((n, p) => n + p.index.length / 3, 0), 878)
  assert.deepEqual(new Set(grilles.map(p => p.layout.order)), new Set([1, -1]))
  const map = primitives.filter(p => p.layout.surface === 'wearing')
  for (const { data } of map) {
    for (let i = 0; i < data.length; i += 15) {
      const kind = data[i + 6]
      if (!kind) continue
      const [, , , c, s] = alignment(start + data[i + 4])
      assert.ok(Math.abs(data[i + 11] - c) + Math.abs(data[i + 12] - s) < .00001)
      const u = data[i + 13], v = data[i + 14]
      assert.ok(Math.abs(u * c + v * s) < .00001)
      assert.equal(u === 0 && v === 0, kind === 2)
    }
  }
  for (const width of [64, 128, 192]) {
    const packets = new Map()
    const { tiles } = publish((name, data) => packets.set('./' + name, data), [third], undefined, undefined, width)
    surveyDecks(tiles)
    function check(t, u) {
      const { y, at } = row(t)
      const [x, , z] = at(u, y)
      const h = crossingHeight(x + 438, z - 100, y)
      assert.ok(Math.abs(h - y - .03) < .026)
      assert.equal(crossingHeight(x + 438, z - 100, y - 3), -Infinity)
    }
    for (const side of [-1, 1]) {
      for (const i of [2, 7, 9]) {
        const t = axes[i][0]
        for (let j = -10; j <= 10; j++) check(t + j * .2, side * 14.23)
      }
      for (let j = 0; j <= 950; j++) check(start + (end - start) * j / 950, side * 11)
    }
    surveyDecks([])
    const edges = new Map()
    let shared = 0
    for (const { key, sheets } of tiles) {
      if (!sheets) continue
      const bed = readSheets(sheets, gunzipSync(packets.get(sheets.url)))
      for (const { page, shape } of bed.rows) {
        if (page.surface !== 'aluminum') continue
        assert.ok(page.sources.every(name => name.includes('third-avenue-bridge/walks.mjs:')))
        const { position, uv } = shape.attributes
        for (let i = 0; i < position.count; i++) {
          const x = position.getX(i), z = position.getZ(i)
          if (x % width && z % width) continue
          const point = [x, position.getY(i), z].join()
          const other = edges.get(point)
          if (other && other.key !== key) {
            assert.ok(Math.abs(other.u - uv.getX(i)) + Math.abs(other.v - uv.getY(i)) < .00001)
            shared++
          }
          edges.set(point, { key, u: uv.getX(i), v: uv.getY(i) })
        }
      }
      bed.dispose()
    }
    assert.ok(shared >= 6)
  }
})

test('Plymouth carries the lamp field, lane coordinates and walkable deck across tile cuts', () => {
  for (const width of [64, 128, 192]) {
    const packets = new Map()
    const { tiles } = publish((name, data) => packets.set('./' + name, data), [site], undefined, undefined, width)
    surveyDecks(tiles)
    for (let i = 0; i <= 860; i++) {
      const row = plymouth.at(graco + (rice - graco) * i / 860)
      for (const u of [-11, 0, 11]) {
        const [x, y, z] = row.world(u)
        assert.ok(Math.abs(crossingHeight(x, z, y) - y) < .003)
      }
    }
    const { x, z } = plymouth.at(passage)
    assert.equal(crossingHeight(x, z, 2.311), -Infinity)
    surveyDecks([])

    const edges = new Map()
    let shared = 0
    for (const { key, sheets } of tiles) {
      if (!sheets) continue
      const bed = readSheets(sheets, gunzipSync(packets.get(sheets.url)))
      for (const { page, shape } of bed.rows) {
        assert.equal(page.surface, 'wearing')
        assert.ok(page.owners.length && page.owners.every(id => id === site.id))
        const { position, axis, profile, directions } = shape.attributes
        for (let i = 0; i < position.count; i++) {
          const x = position.getX(i), z = position.getZ(i)
          if (x % width && z % width) continue
          const at = [x, z].join()
          const values = [position.getY(i), ...[axis, profile, directions].flatMap(a =>
            [a.getX(i), a.getY(i), a.getZ(i), a.getW(i)])]
          const neighbor = edges.get(at)
          if (neighbor && neighbor.key !== key) {
            for (const [j, value] of values.entries()) assert.ok(Math.abs(value - neighbor.values[j]) < .0001)
            shared++
          }
          edges.set(at, { key, values })
        }
      }
      bed.dispose()
    }
    assert.ok(shared >= 3)
  }
})

test('Bluff Street keeps its roof above the floor and carries the lining through the tile edge', () => {
  for (const width of [64, 128, 192]) {
    const packets = new Map()
    const { tiles } = publish((name, data) => packets.set('./' + name, data), [tunnel], undefined, undefined, width)
    surveyDecks(tiles)
    for (let i = 1; i < 800; i++) {
      const station = bluffWest + (bluffEast - bluffWest) * i / 800
      for (const offset of [-2.88, 0, 2.88]) {
        for (const level of [0, 3.89]) {
          const [x, y, z] = bluffPoint(station, offset, level)
          assert.ok(Math.abs(crossingHeight(x, z, y) - y) < .003)
        }
      }
    }
    surveyDecks([])

    const edges = new Map()
    let shared = 0
    for (const { key, sheets } of tiles) {
      if (!sheets) continue
      const bed = readSheets(sheets, gunzipSync(packets.get(sheets.url)))
      for (const { page, shape } of bed.rows) {
        assert.equal(page.surface, 'lining')
        assert.ok(page.owners.length && page.owners.every(id => id === tunnel.id))
        const { position, profile } = shape.attributes
        for (let i = 0; i < position.count; i++) {
          const x = position.getX(i), z = position.getZ(i)
          if (x % width && z % width) continue
          const at = [x, position.getY(i), z].join()
          const values = [profile.getX(i), profile.getY(i), profile.getZ(i)]
          const neighbor = edges.get(at)
          if (neighbor && neighbor.key !== key) {
            for (const [j, value] of values.entries()) assert.ok(Math.abs(value - neighbor.values[j]) < .0001)
            shared++
          }
          edges.set(at, { key, values })
        }
      }
      bed.dispose()
    }
    if (width !== 192) assert.ok(shared >= 6)
  }
})

test('downstream bicycle and walking lanes keep the local sun basis, paint and placing line at every bend', () => {
  for (const [site, at, deck, stamps] of [[tenth, tenthPath.at, 'bikeway', 16], [nine, nineAt, 'greenway', 14]]) {
    const { primitives } = author(site.recipe, site)
    const bands = primitives.filter(item => item.layout.surface === 'wearing')
    assert.ok(bands.length > 100)
    for (const { data, layout, source } of bands) {
      assert.ok(source.includes('/' + deck + '.mjs:'))
      for (let i = 0; i < data.length; i += layout.stride) {
        const { dx, dz } = at(data[i + 4])
        for (const [index, v] of [dz, -dx, dx, dz].entries())
          assert.ok(Math.abs(data[i + 11 + index] - v) < 1e-6)
      }
    }
    const panels = primitives.filter(item => item.layout.surface === 'print')
    assert.equal(panels.length, stamps)
    for (const { layout, source } of panels) {
      assert.ok(layout.whole)
      assert.ok(source.includes('/' + deck + '.mjs:'))
      if (layout.image.key !== 'no9-walk') continue
      const { commands } = layout.image
      assert.deepEqual(commands.find(([name]) => name === 'strokeStyle'), ['strokeStyle', '#e7dccc'])
    }
    if (site === nine) assert.equal(panels.filter(item => item.layout.image.key === 'no9-walk').length, 6)
  }
})
