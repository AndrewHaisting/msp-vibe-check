import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, BufferGeometry, Group, Matrix4, MeshBasicMaterial, Vector3 } from 'three'
import { revealFrames } from '../scene/engine/reveal.js'
import { layer, refine } from '../scene/engine/layer.js'

function select(rows, slots) {
  const budget = { rows, extra: slots, cost: rows.reduce((sum, row) => sum + row.cost, 0) }
  const requests = []
  refine({ want(page, priority, tier) {
    const entry = { page, priority, tier }
    requests.push(entry)
    return entry
  } }, budget)
  return { requests, remaining: budget.extra }
}

test('detail on the next tile can be closer than features on the current one', () => {
  const panel = depth => ({ depth, covered: false, cost: 1, page: { tier: 1, pattern: { url: 'panel' } } })
  const behind = Array.from({ length: 33 }, (_, i) => panel(80 + i))
  const ahead = Array.from({ length: 12 }, (_, i) => panel(5 + i))
  const { requests, remaining } = select([...behind, ...ahead], 33)
  assert.equal(remaining, 0)
  assert.equal(requests.length, 66)
  assert.deepEqual(requests.filter(r => r.tier).map(r => r.priority), [...ahead, ...behind.slice(0, 21)].map(r => 10000 + r.depth))
  assert.ok(ahead.every(row => row.entry && row.asset.page.url === 'panel'))
  assert.ok(behind.slice(21).every(row => row.entry === null))
})

test('an over-budget group yields to a smaller detail and releases its old draw', () => {
  const removed = []
  const child = id => ({ material: {}, userData: {}, removeFromParent() { removed.push(id) } })
  const batch = { depth: 3, cost: 2, meshes: [child(1), child(2)], page: { tier: 1 }, step: 12 }
  const short = { depth: 4, cost: 1, page: { tier: 2, ink: { url: 'ink' } } }
  const { requests, remaining } = select([batch, short], 1)
  assert.equal(remaining, 0)
  assert.equal(requests.length, 2)
  assert.equal(short.asset.tier, 2)
  assert.equal(short.entry.priority, 20004)
  assert.equal(batch.meshes, null)
  assert.equal(batch.step, 0)
  assert.deepEqual(removed, [1, 2])
})

test('a covered rail gives up its draw only after the finer shape has appeared', () => {
  const page = (x, range, variant) => ({
    surface: 'rail', attributes: {}, bounds: [x, 0, 0, x + 1, 1, 1], tier: 1, range, variant,
  })
  const pages = [page(5, 14, 'first'), page(5, 47, 'first'), page(18, 47, 'second')]
  const manifest = { pages, groups: new Map(), lettering: [] }
  const tools = {
    renderer: { domElement: { height: 120 } },
    materials: { rail: new MeshBasicMaterial() },
    ground: { *prepare() {}, mount() {} },
  }
  const frame = new Matrix4()
  const site = { id: 'test-rail', frame, inverse: frame, box: new Box3(), heading: 0 }
  const block = layer(new Group(), site, manifest, tools)
  const values = pages.map(() => new BufferGeometry())
  const pool = { want: page => ({ value: values[pages.indexOf(page)] }) }
  const work = { preparing: false, begin: () => true }
  function draw(x) {
    const budget = { extra: 2, rows: [], cost: 0, distance: 0 }
    block.select(pool, new Vector3(x, 0, 0), 100, null, budget)
    refine(pool, budget)
    block.advance(work, 0, false)
    return block.group.children.map(mesh => pages.indexOf(mesh.userData.source.page))
  }
  for (let i = 0; i < revealFrames; i++) assert.deepEqual(draw(0), [0, 1])
  assert.deepEqual(draw(0), [0, 2])
  assert.deepEqual(draw(-6), [0, 1])
  assert.equal(block.group.children[1].visible, false)
  for (let i = 1; i < revealFrames; i++) draw(-6)
  assert.deepEqual(draw(-12), [0, 1])
  const [fine, fallback] = block.group.children
  assert.ok(fallback.visible)
  assert.equal(fine.userData.opacity + fallback.userData.opacity, 1)
  block.dispose()
  for (const geometry of values) geometry.dispose()
  tools.materials.rail.dispose()
})
