import assert from 'node:assert/strict'
import test from 'node:test'
import { Matrix4, Vector3 } from 'three'
import { author } from '../scene/engine/author.mjs'
import { divide, frame } from '../scene/engine/grid.mjs'
import { definePlace } from '../scene/places/define.mjs'
import { level } from '../scene/river/course.js'
import { site as upper } from '../scene/places/upper-st-anthony-lock/recipe.mjs'
import { site as lower } from '../scene/places/lower-st-anthony-lock/recipe.mjs'
import { site as ford } from '../scene/places/ford-dam/recipe.mjs'
import { site as powerhouse } from '../scene/places/ford-powerhouse/recipe.mjs'
import { site as waterWorks } from '../scene/places/water-works/recipe.mjs'
import { site as museum } from '../scene/places/weisman/recipe.mjs'
import { site as hall } from '../scene/places/bruininks/recipe.mjs'
import { site as garden } from '../scene/places/remembrance-garden/recipe.mjs'
import { site as park } from '../scene/places/gold-medal-park/recipe.mjs'

test('lock masonry keeps the chamber water datum even across the separate powerhouse survey', () => {
  for (const [site, gauge, count] of [[upper, upper, 1260], [lower, lower, 991], [ford, ford, 1405], [powerhouse, ford, 519]]) {
    const { primitives } = author(site.recipe, site)
    assert.equal(primitives.length, count)
    const datum = Math.fround(level(...gauge.origin))
    assert.ok(primitives.every(({ data, layout }) => data[22] === datum && layout.cast && layout.reflect))
    if (site === lower) {
      const gates = primitives.filter(({ data }) => data[13] === Math.fround(-15.46))
      assert.deepEqual(gates.map(({ data }) => data[14]), [-22.525, -1.575, 19.375, 40.325].map(Math.fround))
    }
  }
})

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

test('steel and curtain wall cuts duplicate identical normals and bay coordinates across tile edges', () => {
  for (const [site, kind, cast] of [[museum, 'folded', true], [hall, 'curtain', false]]) {
    const design = author(site.recipe, site)
    const span = 16
    const { world } = frame(site)
    const seam = new Map()
    for (const [key, cell] of divide(site, design, span)) {
      for (const { layout, data, source } of cell.primitives) {
        if (layout.surface !== kind) continue
        assert.equal(layout.cast, cast)
        assert.ok(source.startsWith('scene/places/' + site.id + '/'))
        for (let i = 0; i < data.length; i += layout.stride) {
          const at = world(data[i], data[i + 2])
          if (!at.some(a => Math.abs(a / span - Math.round(a / span)) < 1e-6)) continue
          const corner = data.subarray(i, i + layout.stride).join()
          if (!seam.has(corner)) seam.set(corner, new Set())
          seam.get(corner).add(key)
        }
      }
    }
    assert.ok(seam.size > 25)
    assert.ok([...seam.values()].every(owners => owners.size > 1))
  }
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

function profileArea(primitives) {
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  let area = 0
  for (const { layout, data, index } of primitives) {
    if (layout.surface !== 'profile') continue
    for (let i = 0; i < index.length; i += 3) {
      a.fromArray(data, index[i] * layout.stride)
      b.fromArray(data, index[i + 1] * layout.stride)
      c.fromArray(data, index[i + 2] * layout.stride)
      area += b.sub(a).cross(c.sub(a)).length() / 2
    }
  }
  return area
}

test('gorge arches and haunches conserve surface area and keep each lamp and span exactly once', async () => {
  for (const [id, lamps] of [
    ['dartmouth-bridge', 22], ['short-line-bridge', 10], ['franklin-avenue-bridge', 38],
    ['lake-street-marshall-avenue-bridge', 100], ['intercity-bridge', 146],
  ]) {
    const { site } = await import('../scene/places/' + id + '/recipe.mjs')
    const design = author(site.recipe, site)
    const area = profileArea(design.primitives)
    const members = design.primitives.filter(p => p.layout.instance)
    assert.equal(members.filter(p => p.data[19] > 0).length, lamps)
    for (const side of [64, 128, 192]) {
      const cells = [...divide(site, design, side).values()]
      const fragments = cells.flatMap(cell => cell.primitives)
      assert.equal(cells.flatMap(cell => cell.marks ?? []).filter(mark => mark[1] === 'span').length, 1)
      assert.ok(Math.abs(area - profileArea(fragments)) < area * 1e-6)
      const whole = fragments.filter(p => p.layout.instance)
      assert.equal(whole.length, members.length)
      const unique = new Set(whole)
      assert.ok(members.every(p => unique.has(p)))
      assert.ok(fragments.every(p => p.source.startsWith('scene/places/' + id + '/recipe.mjs:')))
    }
  }
})
