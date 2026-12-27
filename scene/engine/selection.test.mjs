import assert from 'node:assert/strict'
import { test } from 'node:test'
import { choose, prepare } from './selection.js'

const random = seed => () => (seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6d2b79f5 | 0, (seed >>> 0) / 4294967296)

function city(size = 1024, x = 0, z = 0) {
  const half = size / 2
  return {
    file: [size, x, z].join(), bytes: 1, error: size / 64, low: [x, 0, z], high: [x + size, 10, z + size],
    ...size > 32 && { children: [0, 1, 2, 3].map(q => city(half, x + (q & 1) * half, z + (q >> 1) * half)) },
  }
}

const every = node => [node, ...node.children?.flatMap(every) ?? []]
const view = { scale: 800, tolerance: 2, inView: () => true, frame: 1, open() {} }

function coverage(drawn) {
  const cells = new Uint8Array(1024)
  for (const { low, high } of drawn) for (let i = low[0]; i < high[0]; i += 32) for (let j = low[2]; j < high[2]; j += 32) cells[i / 32 + j]++
  return cells
}

test('a loaded city is drawn once everywhere, within the pixel tolerance', () => {
  const root = prepare(city())
  for (const node of every(root)) node.tile = {}
  const eye = [100, 5, 100], { drawn, missing, blur } = choose(root, { ...view, eye, want: () => assert.fail('asked for a loaded tile') })
  assert.ok(coverage(drawn).every(n => n === 1))
  assert.equal(missing, 0)
  assert.equal(blur, 0)
  const sizes = new Set(drawn.map(n => n.high[0] - n.low[0]))
  assert.ok(sizes.size > 2)
})

test('any mix of loaded tiles leaves no hole or overlap once the root has arrived', () => {
  for (let seed = 1; seed < 60; seed++) {
    const roll = random(seed), root = prepare(city())
    for (const node of every(root)) if (roll() < .5) node.tile = {}
    root.tile = {}
    const { drawn } = choose(root, { ...view, eye: [roll() * 1024, 5, roll() * 1024], want() {} })
    assert.ok(coverage(drawn).every(n => n === 1), 'seed ' + seed)
  }
})

test('a cold arrival asks for the rough cut before finer or hidden tiles', () => {
  const root = prepare(city()), asked = new Map()
  const inView = node => node.low[0] < 512
  choose(root, { ...view, eye: [256, 300, 256], rough: 16, inView, want: (node, urgency) => asked.set(node, Math.max(urgency, asked.get(node) ?? 0)) })
  const ranked = [...asked].sort((a, b) => b[1] - a[1]), patient = ranked.findIndex(([, urgency]) => urgency <= 4)
  assert.ok(patient > 0)
  for (const [node] of ranked.slice(0, patient)) assert.ok(inView(node) || !node.parent)
  const finest = Math.min(...ranked.slice(0, patient).filter(([n]) => n.parent).map(([n]) => n.error))
  assert.ok(finest > Math.min(...ranked.map(([n]) => n.error)))
})

test('blur reports how far the drawn tiles are from the wanted detail', () => {
  const root = prepare(city())
  root.tile = {}
  const coarse = choose(root, { ...view, eye: [100, 5, 100], want() {} }).blur
  for (const node of every(root)) if (node.high[0] - node.low[0] >= 256) node.tile = {}
  const better = choose(root, { ...view, eye: [100, 5, 100], want() {} }).blur
  assert.ok(coarse > better && better > view.tolerance)
})
