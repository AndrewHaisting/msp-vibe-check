import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { walkStreets, strokes } from '../scene/geography/street-plan.js'

const data = readFileSync(new URL('../scene/assets/flight/streets.bin', import.meta.url))

function crossing(x) {
  const sections = []
  walkStreets(data, (path, kind, width, lanes) => {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [u, v] = path[i]
      if (x < Math.min(a, u) || x >= Math.max(a, u)) continue
      const z = b + ((x - a) * (v - b)) / (u - a)
      if (z > 77 && z < 222) sections.push({ z, kind, width, lanes })
    }
  })
  return sections
}

test('the riverwalk, bike trail and parkway stay distinct beside the post office', () => {
  const cuts = crossing(220)
  for (const [kind, z] of [
    [0, 127.7],
    [2, 136.1],
    [5, 150.5],
  ]) {
    assert.ok(cuts.some((c) => c.kind === kind && Math.abs(c.z - z) < 1))
  }
  const under = crossing(61)
  assert.ok(under.some((c) => c.kind === 5 && c.lanes === 2 && c.z > 204))
  assert.ok(
    !under.some((c) => c.kind === 6),
    'the elevated Hennepin deck must not be painted on the park below',
  )
  assert.equal(crossing(414).filter((c) => c.kind === 5 && c.lanes === -1).length, 2)
})

test('the street rasterizer never connects two independent paths', () => {
  const { position, section, indices } = strokes(data)
  assert.ok(position.every(Number.isFinite))
  assert.ok(section.every(Number.isFinite))
  assert.equal(section.length / 4, position.length / 3)
  for (let i = 0; i < indices.length; i += 6) {
    const start = indices[i],
      end = indices[i + 2]
    assert.ok(end + 1 < position.length / 3)
    assert.ok(position[3 * end + 2] > position[3 * start + 2])
    assert.equal(section[4 * start + 1], section[4 * end + 1])
  }
})
