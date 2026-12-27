import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Soup, mason } from '../compile/soup.js'
import { clipReach, crowding, evenly, fittings, rounded, socketReach, supportsFor, tubeRadius } from './fittings.js'

const flat = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

test('tube supports slide along the tube to miss every bulb socket', () => {
  const path = [[0, 0, .05], [3, 0, .05]], sockets = Array.from({ length: 25 }, (_, i) => [i * .125, .02, 0])
  const supports = supportsFor(path, sockets)
  assert.ok(supports.length >= 9)
  for (const at of supports) for (const s of sockets) assert.ok(flat(at, s) > socketReach + clipReach)
})

test('a crowded tube and a tube through a socket are reported to the author', () => {
  const soup = new Soup(), kit = fittings({ make: mason(soup) })
  assert.throws(() => supportsFor([[0, 0, .05], [1, 0, .05]], Array.from({ length: 40 }, (_, i) => [i * .025, 0, 0])), /No room/)
  assert.throws(() => kit.tube([[0, 0, .05], [1, 0, .05]], [[.5, .02, 0]]), /through a bulb socket/)
})

test('a signboard keeps both tubes clear of its bulbs at any size', () => {
  for (const [width, height] of [[1.4, .8], [2.4, 1.2], [5, 1.6]]) {
    const soup = new Soup(), { sockets } = fittings({ make: mason(soup), letters: { write() {} } }).signboard({ at: [0, 0, 0], width, height })
    const row = evenly(rounded(-width / 2 + .1, width / 2 - .1, -height / 2 + .1, height / 2 - .1, 0, .07), .115)
    assert.equal(sockets, row.length)
    for (const inset of [.055, .155]) assert.ok(crowding(rounded(-width / 2 + inset, width / 2 - inset, -height / 2 + inset, height / 2 - inset, .045, .05), row) > socketReach + tubeRadius)
    assert.ok(soup.position.subarray(0, soup.vertices * 3).every(Number.isFinite))
  }
})

test('a bent tube keeps its full width through every turn', () => {
  const soup = new Soup(), path = rounded(-1, 1, -1, 1, 0, .3, 8), sides = 6
  mason(soup).tube(0, path, .02, 0xffffff, sides)
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < sides; j++) {
    const [a, b] = [i, i + 1].map(row => soup.position.subarray((row * (sides + 1) + j) * 3, (row * (sides + 1) + j) * 3 + 3))
    const middle = path[i].map((v, k) => (v + path[i + 1][k]) / 2)
    assert.ok(Math.hypot(...middle.map((v, k) => (a[k] + b[k]) / 2 - v)) > .0185)
  }
})
