import { test } from 'node:test'
import assert from 'node:assert/strict'
import { indexGround, nearbyFaces } from '../scene/geography/ground.js'
import { drape, join } from '../scene/geography/ribbon.js'
import { strips, onStrip, clearStrips, markStrip } from '../scene/geography/lines.js'
import network from '../scene/geography/network.json' with { type: 'json' }

function inspect(parts, start) {
  const ids = new Set()
  let last = start, length = 0, steepest = 0
  for (const p of parts) {
    assert.ok(p.way && p.nodes.length >= 2)
    assert.ok(['tag', 'estimate'].includes(p.widthSource))
    assert.ok(p.width >= 1 && p.width <= 25)
    if (last) assert.deepEqual(p.nodes[0], last)
    for (const [i, point] of p.nodes.entries()) {
      const [id, x, y, z] = point
      assert.ok(Number.isSafeInteger(id) && [x,y,z].every(Number.isFinite))
      if (i) {
        const d = Math.hypot(x - last[1], z - last[3])
        assert.ok(d > 0)
        length += d
        steepest = Math.max(steepest, Math.abs(y - last[2]) / d)
      }
      ids.add(id)
      last = point
    }
  }
  return { ids, length, last, steepest }
}

test('continuous Camden to Ford chains retain road detours and bypass the campus closure', () => {
  const west = inspect(network.west), east = inspect(network.east)
  assert.ok(Math.abs(west.length - 17582.3) < .1 && Math.abs(east.length - 18959.45) < .1)
  assert.ok(west.steepest < .082 && east.steepest < .082)
  assert.ok(network.west.some(p => p.name === 'North 2nd Street'))
  assert.ok(network.east.some(p => p.name === 'East River Parkway'))
  assert.ok(!network.east.some(p => [704086795, 704086796].includes(p.way)))
})

test('both tips of 22 mapped deck paths connect by shared node ID to the correct bank', () => {
  const { west, east, crossings } = network
  const a = inspect(west), b = inspect(east)
  assert.equal(new Set(crossings.map(c => c.name)).size, 13)
  assert.equal(new Set(crossings.map(c => c.deck.way)).size, 22)
  for (const c of crossings) {
    const { last: end, length } = inspect([c.deck])
    const { profile } = c.deck
    assert.ok(Math.abs(profile.at(-1)[0] - length) < .001)
    assert.equal(profile[0][0], 0)
    for (let i = 1; i < profile.length; i++) {
      const ds = profile[i][0] - profile[i-1][0]
      assert.ok(ds > 0 && ds <= 5.001 && Number.isFinite(profile[i][1]))
    }
    const left = inspect(c.west, c.deck.nodes[0])
    const right = inspect(c.east, end)
    assert.ok(a.ids.has(left.last[0]) && b.ids.has(right.last[0]), c.name)
  }
})

test('paving retains separate small decks and clears trees along bends', () => {
  let spans = 0, count = 0, bankSpans = 0
  strips((type, half, line, bankSpan) => {
    if (bankSpan) bankSpans++
    if (line[0].y !== null) spans++
    assert.ok(half > 0 && Number.isInteger(type))
    assert.ok((type >= 0 && type <= 9) || (type >= 16 && type <= 21))
    if (bankSpan) assert.ok([0, 2, 4, 8].includes(type))
    for (let i = 1; i < line.length; i++) {
      assert.ok(line[i].station > line[i - 1].station)
      count++
    }
  })
  assert.ok(count > 9000 && spans >= 9)
  assert.equal(bankSpans, 9)
  markStrip({x:-80, z:-80}, {x:80, z:80}, 2)
  assert.ok(onStrip(-24, -25) && onStrip(0, 0))
  assert.ok(!onStrip(0, 4) && !onStrip(83, 83))
  clearStrips()
  assert.ok(!onStrip(0, 0))
})

test('draping clips both sides of a hill once even across negative grid cells', () => {
  const vertices = [-72,0,-72, -72,0,72, 72,0,72, 72,0,-72, 0,7.2,0]
  indexGround(vertices, [0,1,4, 1,2,4, 2,3,4, 3,0,4])
  let visited = 0
  nearbyFaces(-60, -60, 60, 60, () => visited++)
  assert.equal(visited, 4)
  const path = [{x:-59,z:0,station:0,y:null}, {x:59,z:0,station:118,y:null}]
  join(path, 1.5)
  let area = 0
  const draw = drape((p, n) => {
    for (let i = 0; i < n; i += 3) {
      const expected = 7.2 - .1 * Math.max(Math.abs(p[i]), Math.abs(p[i+2]))
      assert.ok(Math.abs(expected - p[i+1]) < 1e-8)
      const j = (i + 3) % n
      area += (p[i+2] * p[j] - p[i] * p[j+2]) * .5
    }
  })
  draw(...path, 1, 0)
  assert.ok(Math.abs(area - (118 + 2 * path[0].cap) * 3) < 1e-6)
})
