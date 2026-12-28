import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { publish } from '../scene/engine/world.mjs'
import { readSheets } from '../scene/engine/surfaces.js'
import { crossingHeight, surveyDecks } from '../scene/geography/floors.js'
import { graco, passage, plymouth, rice } from '../scene/geography/plymouth.js'
import { site } from '../scene/places/plymouth-avenue-bridge/recipe.mjs'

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
