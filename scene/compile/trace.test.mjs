import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildSite } from '../build.mjs'
import { species } from '../library/species.js'
import { explain, hitPlant, hitTriangle, trace } from './trace.mjs'

test('a ray finds the nearest surface and the nearest plant in front of it', () => {
  const wall = z => [-1, 0, z, 1, 0, z, 0, 2, z]
  const soup = { position: Float32Array.from([wall(-5), wall(-3), wall(4)].flat()), index: Uint32Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8]), corners: 9 }
  assert.deepEqual(hitTriangle(soup, [0, 1, 0], [0, 0, -1]), { corner: 3, distance: 3 })
  assert.equal(hitTriangle(soup, [9, 1, 0], [0, 0, -1]).corner, -1)
  const plants = [[-20, 8], [-10, 8], [10, 8]].map(([z, height]) => ({ x: 0, y: 0, z, height, spread: 1 }))
  assert.equal(hitPlant(plants, [0, 2, 0], [0, 0, -1]).plant, 1)
  assert.equal(hitPlant(plants, [0, 2, 0], [0, 0, -1], 4).plant, -1)
})

test('a Tyler Street window and a tree lead back to the calls that made them', async () => {
  const sources = ['./places/tyler-street/place.js'], toward = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]
  const window = await trace({ eye: [-677.38, 15.11, -2005.62], toward: toward(.239, .07), sources })
  assert.equal(window.finish, 'glass')
  assert.ok(window.steps.some(({ file, name, line }) => file === 'scene/districts/tyler/front.js' && name === 'livefront' && line > 1))
  assert.match(explain(window), /Placed at scene\/districts\/tyler\/wall\.js:\d+/)
})

test('a plant is described with its species, sources and whether it was observed', () => {
  const describe = (kind, observed) => explain({ distance: 4, kind, species: species[kind], plant: { height: 5, observed }, steps: [{ file: 'scene/a.js', line: 3, name: 'bed' }] })
  const berry = describe('serviceberry', 'City inventory, 2010')
  assert.match(berry, /Smooth serviceberry \(Amelanchier laevis\)/)
  assert.match(berry, /Observed here: City inventory, 2010/)
  assert.match(berry, /Blooms Apr 20 to May 20/)
  assert.match(berry, /https:/)
  assert.match(describe('tree', false), /Generic tree[^]*Chosen by the artist/)
})

test('the published viewer leaves the tracing tool out', async () => {
  const text = ({ files }) => [...files.values()].filter(f => f.type === 'text/javascript').map(f => f.body.toString()).join()
  const [published, local] = [await buildSite(), await buildSite({ authoring: true })].map(text)
  assert.ok(!published.includes('trace?ray') && local.includes('trace?ray'))
})
