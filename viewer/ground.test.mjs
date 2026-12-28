import { gradeLayers, refine } from '../scene/river/refine.js'
import { millPoint, millReach } from '../scene/geography/raceway.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Float32BufferAttribute } from 'three'
import { gridHeight, ground, indexGround } from '../scene/geography/ground.js'
import { level } from '../scene/river/course.js'
import { FloatRows } from '../scene/records.js'
import { embankment as railGround, crossingHeight, surveyDecks } from '../scene/geography/floors.js'
import { publish } from '../scene/engine/world.mjs'
import { site as island } from '../scene/places/nicollet-rail-cut/recipe.mjs'
import { site as west } from '../scene/places/west-river-rail-approach/recipe.mjs'
import { site as east } from '../scene/places/main-street-rail-approach/recipe.mjs'
import { site as street } from '../scene/places/nicollet-street-bridge/recipe.mjs'

for (const rowMajor of [false, true]) {
  test('a sloping ground strip follows its triangles in ' + (rowMajor ? 'row' : 'column') + ' order', () => {
    const a = [1, 2, 5],
      b = [1, 4, 1],
      c = [3, 10, 6],
      d = [3, 6, 2]
    const p = new Float32BufferAttribute((rowMajor ? [b, d, a, c] : [a, b, c, d]).flat(), 3)
    const height = gridHeight(p, 2, 2, rowMajor)
    for (const [x, y, z] of [a, b, c, d]) assert.equal(height(x, z), y)
    assert.equal(height(2, 3.5), 4)
    assert.equal(height(2, 4.5), 5)
    assert.equal(height(2, 2.5), 4.5)
    assert.equal(height(0.999, 3.5), -Infinity)
    assert.equal(height(2, 5.6), -Infinity)
    assert.equal(height(2, 1.4), -Infinity)
  })
}
test('rail embankments stop at the two river channels and leave the underpass open', () => {
  surveyDecks(publish(() => {}, [west, island, street, east]).tiles)
  const at = (t) => railGround(-246.02 - 0.204 * t, 42.2 + 0.979 * t)
  for (const t of [-390, -260, -146, -14, 176]) assert.ok(at(t) > 6 && at(t) < 8)
  for (const t of [-330, 0, 26, 57, 116]) assert.equal(at(t), -Infinity)
  assert.equal(railGround(-254, -103), -Infinity)
  assert.ok(railGround(-231, -103) > 14)
  assert.ok(railGround(-213, -103) < 8)
  const shore = t => at(t / (.204 ** 2 + .979 ** 2))
  assert.ok(shore(-10.671) > 7)
  assert.equal(shore(-10.669), -Infinity)
  assert.ok(shore(-297.119) > 6)
  assert.equal(shore(-297.121), -Infinity)
  assert.equal(crossingHeight(-213, -103, 11.849), -Infinity)
  assert.ok(crossingHeight(-213, -103, 11.85) > 14)
  surveyDecks([])
  assert.equal(railGround(-213, -103), -Infinity)
  assert.equal(crossingHeight(-213, -103, 22), -Infinity)
})

test('packed cells span negative grid boundaries and retain the first overlapping face', () => {
  const bank = [-96, 1, -48, 96, 5, -48, -96, 7, 48]
  const duplicate = bank.map((v, i) => (i % 3 === 1 ? v + 9 : v))
  indexGround(
    new Float64Array([...bank, ...duplicate, 96, 11, 48]),
    new Uint16Array([0, 1, 2, 3, 4, 5, 2, 1, 6]),
  )
  assert.equal(ground(-96, -48), 1)
  assert.equal(ground(-48, 0), 5)
  assert.equal(ground(0, 0), 6)
  assert.equal(ground(96, 48), 11)
  for (const [x, z] of [
    [-97, 48],
    [97, 42],
    [0, 54],
    [6e6, -2e6],
  ]) {
    assert.equal(ground(x, z), level(x, z) - 1)
  }
})

test('packing member data across blocks omits spare slots and fills an existing instance buffer', () => {
  const rows = new FloatRows(2, 3)
  assert.equal(rows.pack().length, 0)
  const pairs = []
  for (let i = 0; i < 8; i++) {
    const start = rows.next()
    rows.block[start] = i + 0.5
    rows.block[start + 1] = -i
    pairs.push(i + 0.5, -i)
    const buffer = new Float32Array(pairs.length)
    assert.equal(rows.pack(buffer), buffer)
    assert.deepEqual([...buffer], pairs)
    assert.deepEqual([...rows.pack()], pairs)
  }
})

test('local ground refinement shares the new edge between adjacent triangles', () => {
  const data = new Float64Array([0, 1, 0, 12, 2, 0, 12, 4, 12, 0, 3, 12])
  const fine = refine(data, new Float32Array(16), [0, 3, 2, 0, 2, 1], {
    bounds: [0, 0, 12, 12],
    spacing(x, z) {
      return x > z ? 1.5 : 2.4
    },
    height(x, z, h) {
      return h - 12 * Math.sin(x * 0.23) * Math.sin(z * 0.23)
    },
  })
  assert.ok(fine.xyz.length > data.length)
  assert.equal(fine.xyz.length * 4, fine.strata.length * 3)
  const edges = new Map()
  let area = 0
  for (let i = 0; i < fine.index.length; i += 3) {
    const [a, b, c] = fine.index.slice(i, i + 3)
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const k = [Math.min(u, v), Math.max(u, v)].join('/')
      edges.set(k, (edges.get(k) ?? 0) + 1)
    }
    const p = fine.xyz
    area +=
      0.5 *
      ((p[3 * b + 2] - p[3 * a + 2]) * (p[3 * c] - p[3 * a]) -
        (p[3 * b] - p[3 * a]) * (p[3 * c + 2] - p[3 * a + 2]))
  }
  assert.equal(area, 144)
  for (const [pair, n] of edges) {
    const [a, b] = pair.split('/').map(Number)
    const onBoundary = [0, 2].some(
      (i) => fine.xyz[3 * a + i] === fine.xyz[3 * b + i] && [0, 12].includes(fine.xyz[3 * a + i]),
    )
    assert.equal(n, onBoundary ? 1 : 2)
  }
})

test('the lower mill walk clears the tailwater and the canal cuts below it', () => {
  for (const s of [10, 36, 69, 106, 137, 163]) {
    const h = (d) => millReach.height(...millPoint(s, d), 0, new Float32Array(4), 0)
    const water = (d) => level(...millPoint(s, d))
    const d = 55 + 0.086 * s
    assert.ok(h(d) < water(d) - 0.3)
    assert.ok(h(0) > -0.76 && h(0) < 0.1)
  }
  for (const [s, d] of [
    [5.5, 41],
    [18.2, 38.1],
    [42.2, 41.4],
    [35.7, 64.5],
    [89.7, 75.5],
  ]) {
    const p = millPoint(s, d)
    const h = millReach.height(...p, 0, new Float32Array(4), 0)
    assert.ok(h < -12.51)
    assert.ok(level(...p) < -15)
  }
})

test('overlapping grade layers preserve order and boundaries in negative and positive cells', () => {
  const field = gradeLayers([
    { bounds: [-96, -96, 48, 0], spacing: () => 2, height: (x, z, y) => y + 3 },
    { bounds: [-48, -48, 96, 48], spacing: () => 1, height: (x, z, y) => y * 2 },
  ])
  const soil = [77, 88]
  assert.deepEqual(field.bounds, [-96, -96, 96, 48])
  for (const [x, z, expected, spacing] of [
    [-96, -96, 4, 2], [-48, -48, 8, 1], [48, 0, 8, 1], [96, 48, 2, 1],
  ]) {
    assert.equal(field.spacing(x, z), spacing)
    assert.equal(field.height(x, z, 1, soil, 1), expected)
    assert.equal(soil[1], expected - level(x, z))
    assert.equal(soil[0], 77)
  }
  assert.equal(field.spacing(-97, -48), Infinity)
  assert.equal(field.height(96.01, 0, 1, soil, 0), 1)
  assert.equal(soil[0], 77)
})
