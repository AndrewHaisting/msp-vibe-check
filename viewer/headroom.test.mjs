import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blockRoute } from '../performance/block-route.mjs'
import { block, displayPoints, focal } from '../performance/block.mjs'
import { garden } from '../performance/garden.mjs'
import { author } from '../scene/engine/author.mjs'
import { streetHeight } from '../scene/places/tyler/ground.js'
import { heading, origin } from '../scene/places/tyler/frame.js'

test('the lighting load keeps the same focus and mechanical clearance through the densest rack', () => {
  const points = displayPoints(120)
  for (let count = 0; count <= points.length; count++)
    assert.deepEqual(displayPoints(count), points.slice(0, count))
  assert.throws(() => displayPoints(121))
  assert.deepEqual(points[0], [0, 0])
  for (const [i, [x, y]] of points.entries()) {
    assert.ok(Math.abs(x) + .09 < 1.80)
    assert.ok(y + 1.65 + .17 < 3.905 - .288 - .143)
    for (const [u, v] of points.slice(i + 1))
      assert.ok(Math.abs(x - u) > .18 || Math.abs(y - v) > .34)
  }
})

test('a denser block uses the normal published place and retains its street and lighting', () => {
  const base = block(0).workload, { workload, catalog } = block(4)
  assert.equal(workload.counts.bulkhead - base.counts.bulkhead, 128)
  assert.equal(workload.counts.bistro - base.counts.bistro, 1536)
  assert.equal(workload.counts.clump, base.counts.clump)
  assert.ok(workload.lights > base.lights + 128)
  assert.ok(workload.fullTriangles - base.fullTriangles > 4e6)
  assert.ok(catalog.sites.some(site => site.id === 'tyler'))
})

test('the mixed load varies built steel and both flower species without blocking the aisle', () => {
  const { placements, parts } = author(group => group('skin', ({ make }) => garden(make, 0, 0, 0, 3, 0)))
  assert.equal(placements.length, 168)
  for (const id of ['oxeye', 'susan']) assert.equal(placements.filter(item => item.species === id).length, 56)
  assert.ok(placements.every(item => Math.abs(item.at[0]) > .6 && Math.abs(item.at[0]) < 1.85))
  const { spans, position } = parts[0]
  assert.ok(spans.length > 80)
  assert.ok(spans.every(({ bounds: [x, , z, u, h, v] }) => (u < -.56 || x > .56) && z > 0 && v < 3.91 && h < 3.6))
  assert.notDeepEqual(position, author(group => group('skin', ({ make }) => garden(make, 0, 0, 0, 7, 0))).parts[0].position)
})

test('the close camera and the four flight heights use matched poses on the return', () => {
  const local = pose => {
    const x = pose.x - origin[0], z = pose.z - origin[1]
    return [x * Math.cos(heading) - z * Math.sin(heading), x * Math.sin(heading) + z * Math.cos(heading)]
  }
  const samples = fast => blockRoute(fast).filter(row => row.sample)
  const stops = samples(false)
  assert.deepEqual(stops, samples(true))
  const byName = name => stops.find(pose => pose.name === name)
  for (const pose of stops.filter(row => !row.night)) {
    const other = byName(pose.name.replace('day', 'night'))
    for (const key of ['x', 'y', 'z', 'yaw', 'pitch']) assert.equal(pose[key], other[key])
  }
  for (const [view, level] of [['street', 1.65], ['40 m', 40], ['150 m', 150], ['400 m', 400]]) {
    const pose = byName('day ' + view)
    assert.ok(Math.abs(pose.y - streetHeight(...local(pose)) - level) < 1e-8)
  }
  for (const distance of [25, 50]) {
    const pose = byName('day display ' + distance + ' cm')
    const [x, z] = local(pose)
    assert.ok(Math.abs(focal.z - z - distance / 100) < 1e-8)
    assert.ok(Math.abs(focal.x - x) < 1e-8)
    assert.equal(pose.y, focal.y)
  }
})
