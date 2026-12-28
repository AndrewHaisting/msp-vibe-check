import { test } from 'node:test'
import assert from 'node:assert/strict'
import { author } from '../scene/engine/author.mjs'
import { floorGrid } from '../scene/geography/floors.js'
import { stripIndex } from '../scene/geography/lines.js'
import { pavedGround } from '../scene/geography/paving.js'
import { site as school } from '../scene/places/delasalle/recipe.mjs'
import { site as tracks } from '../scene/places/island-crossings/recipe.mjs'
import { site as stadium } from '../scene/places/delasalle-stadium/recipe.mjs'

test('a later drawing cannot change geometry or gardens and a gradient survives serialization', () => {
  let sequence = 0
  function sample({ signs, landscape }) {
    const draw = signs.stamp('bill', 64, 64, ctx => ctx.fillRect(++sequence, 0, 16, 16))
    draw([0, 1, 2], [1, 0, 0], [0, 1, 0])
    landscape.garden(++sequence, 0, 2, 3)
    draw([4, 1, 2], [1, 0, 0], [0, 1, 0])
    signs.stamp('spare', 4, 4, () => { throw Error('No placement') })
  }
  const { primitives, marks } = author(group => group('skin', sample))
  assert.equal(sequence, 2)
  assert.equal(marks[0][2], 1)
  assert.deepEqual(primitives[1].layout.image.commands, [['fillRect', 2, 0, 16, 16]])
  const signals = author(tracks.recipe, tracks).primitives.flatMap(p => p.layout.image ?? [])
  const paints = structuredClone(signals).flatMap(s => s.commands.map(c => c[1])).filter(g => g?.type === 'createRadialGradient')
  assert.equal(paints.length, 16)
  assert.deepEqual(paints[0].stops.map(([x]) => x), [0, .63, 1])
})

test('the pedestrian stencil copies the fill into its strokes across canvas save and restore', () => {
  function sample({ signs }) {
    const panel = signs.stamp('walker', 108, 206, ctx => {
      ctx.fillStyle = '#e7dccc'
      ctx.save()
      const fade = ctx.createLinearGradient(0, 0, 10, 0)
      ctx.fillStyle = fade
      ctx.strokeStyle = ctx.fillStyle
      fade.addColorStop(0, '#332811')
      ctx.restore()
      ctx.strokeStyle = ctx.fillStyle
    })
    panel([0, 0, 0], [1, 0, 0], [0, 1, 0])
  }
  const { primitives } = author(group => group('skin', sample))
  const commands = JSON.parse(JSON.stringify(primitives[0].layout.image.commands))
  const strokes = commands.filter(([name]) => name === 'strokeStyle')
  assert.deepEqual(strokes[0][1].stops, [[0, '#332811']])
  assert.deepEqual(strokes[1], ['strokeStyle', '#e7dccc'])
})

test('goal net, fence and west entrance keep their own builders, heights and sections', () => {
  const panels = author(stadium.recipe, stadium).primitives.filter(p => p.layout.surface === 'netting')
  assert.equal(panels.length, 97)
  assert.ok(panels.every(p => /delasalle-stadium\/recipe.mjs:\d+ · stadium/.test(p.source)))
  const { decks } = author(school.recipe, school)
  const grid = floorGrid()
  const release = grid.add(decks[0])
  for (let j = 0; j < 13; j++) {
    for (const x of [-68.23, -66.2, -64.17]) {
      const at = grid.height(x, -6.344 + j * .311, 10)
      assert.ok(Math.abs(at - (8.783 - j * .17)) < 1e-6)
    }
  }
  release()
  assert.equal(grid.size, 0)
})

test('a planting clearance in one place has no effect on the surveyed street edges', () => {
  const local = stripIndex()
  assert.equal(pavedGround(-191, -221), true)
  const x = -344, z = -81
  assert.equal(pavedGround(x, z), false)
  local.markStrip({ x, z }, { x: x + 2, z: z + 2 }, 1.5)
  assert.ok(local.onStrip(x, z))
  assert.equal(pavedGround(x, z), false)
})
