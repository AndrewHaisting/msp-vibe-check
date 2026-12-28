import assert from 'node:assert/strict'
import test from 'node:test'
import { Matrix4, Vector3 } from 'three'
import { author } from '../scene/engine/author.mjs'
import { divide, frame } from '../scene/engine/grid.mjs'
import { definePlace } from '../scene/places/define.mjs'
import { site as waterWorks } from '../scene/places/water-works/recipe.mjs'
import { site as garden } from '../scene/places/remembrance-garden/recipe.mjs'
import { site as park } from '../scene/places/gold-medal-park/recipe.mjs'

test('a separate survey frame preserves a rotated plate, its normal, water level and rivets', () => {
  const survey = [104, -200, 7, 0]
  function wall({ make }) {
    const panel = make.sections({ survey, water: -13 })
    panel.box(0xa02233, -4, 13, 2, 12, 3, 1, .6, 2, -1)
    panel.panel(0x528264, [[-10, 3, 2], [2, 3, 2], [2, 6, 2], [-10, 6, 2]])
  }
  const site = definePlace({ id: 'facing', origin: [99, -198], heading: -.62, floor: 1 }, { skin: wall })
  const { primitives: [beam, face] } = author(site.recipe, site)
  const { world } = frame(site)
  assert.equal(beam.layout.surface, 'riveted')
  assert.equal(beam.data[21], -1)
  assert.equal(beam.data[22], -13)
  const pose = new Matrix4().fromArray(beam.data)
  const p = new Vector3(.5, 0, 0).applyMatrix4(pose)
  const [x, z] = world(p.x, p.z)
  assert.ok(Math.abs(x - 106) + Math.abs(z + 202) < .00001)
  const normal = new Vector3().fromArray(face.data, 3).transformDirection(new Matrix4().makeRotationY(site.heading))
  assert.ok(normal.distanceTo(new Vector3(1, 0, 0)) < .00001)
  assert.equal(face.data[12], -13)
})

test('the park beds, terrace trees, lit slats and animated water sheet have a unique owner at each grid size', () => {
  for (const [site, kinds] of [[waterWorks, { garden: 19, tree: 15 }], [garden, { grass: 564 }], [park, { garden: 9 }]]) {
    const design = author(site.recipe, site)
    for (const item of design.primitives) assert.ok(item.source.startsWith('scene/places/' + site.id + '/recipe.mjs:'))
    const instances = design.primitives.filter(item => item.layout.instance)
    if (site === park) assert.ok(instances.some(item => item.data[19] > 1.5 && item.data[18] === 1))
    if (site === garden) {
      const stack = design.primitives.filter(p => p.layout.surface === 'cascade')
      assert.equal(stack.length, 1)
      assert.equal(stack[0].layout.range, 192)
      assert.equal(stack[0].layout.shader, 'scene/library/cascade.js')
    }
    for (const side of [64, 128, 192]) {
      const cells = [...divide(site, design, side).values()]
      const records = cells.flatMap(cell => cell.marks ?? [])
      for (const [type, count] of Object.entries(kinds)) assert.equal(records.filter(r => r[1] === type).length, count)
      const whole = cells.flatMap(cell => cell.primitives).filter(item => item.layout.instance)
      assert.equal(whole.length, instances.length)
      assert.equal(new Set(whole).size, instances.length)
    }
  }
})
