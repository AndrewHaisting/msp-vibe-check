import test from 'node:test'
import assert from 'node:assert/strict'
import { contributions } from '../performance/contributions.mjs'
import { distributed, sampleSize } from '../performance/scenarios.mjs'
import { surveyFloor } from '../scene/engine/grade.js'

test('whole-city copies resize the survey, physical lights and room maps with the buildings', () => {
  const catalog = distributed(3)
  const sites = catalog.sites.slice(0, 3)
  const { asset, result } = contributions(catalog, sites)
  function read(site) {
    const parts = result.map(r => r.part).filter(part => part.id === site.id)
    const { grade } = asset(parts.find(p => p.survey).survey)
    const { rooms } = asset(parts.find(p => p.atlas).atlas)
    const fixtures = parts.flatMap(p => Array.from({ length: p.fixtures.length }, (_, i) => p.fixtures.at(i)))
    return { grade, rooms, pages: parts.flatMap(p => p.pages), fixtures }
  }
  const [tyler, small, large] = sites
  const base = read(tyler)
  const height = surveyFloor(tyler, base.grade).at
  for (const [i, site] of [small, large].entries()) {
    const size = sampleSize(i + 1)
    const resize = v => v * size
    const level = v => site.floor + (v - site.floor) * size
    assert.deepEqual(site.coverage, tyler.coverage.map(resize))
    assert.deepEqual(site.surround, tyler.surround.map(resize))
    const current = read(site)
    const at = surveyFloor(site, current.grade).at
    assert.deepEqual(current.rooms[0], base.rooms[0].map((v, i) => i % 3 === 1 ? level(v) : resize(v)))
    for (const [u, v] of [[0, 0], [1, 1], [.5, .5]]) assert.ok(Math.abs(at(u, v) - level(height(u, v))) < .04)
    const lamp = current.fixtures.find(([at]) =>
      at.every((v, k) => Math.abs(v - (k === 1 ? level : resize)(base.fixtures[0][0][k])) < .001))
    assert.ok(lamp)
    assert.equal(lamp.length, base.fixtures.at(0).length)
    assert.equal(lamp[3], base.fixtures.at(0)[3] * size)
    assert.ok(current.pages.some(page => page.model && base.pages.some(other => other.url === page.url)))
  }
})
