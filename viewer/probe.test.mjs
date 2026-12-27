import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bake } from '../scene/engine/bake.mjs'
import { compile } from '../scene/engine/compile.mjs'
import { encodeManifest, decodeManifest } from '../scene/engine/manifest.js'
import { probeMap, shadeMap, floorSize, layerBytes, probeSize, probeRows } from '../scene/library/probe.js'
import { lampGrid } from '../scene/library/lamp-grid.js'
import { drainLoop } from '../scene/library/fermenter.mjs'
import { BRICK, STEEL, WINDOW } from '../scene/library/mason.js'

test('a window enters only its own room and the sash interrupts its reflection', () => {
  const data = compile(group => group('skin', function tallWindows({ make, light }) {
    light.room([0, 0, 0, 12, 8, 8])
    light.room([13, 0, 0, 23, 8, 8])
    light.lamp([2, 2, 2], 0xffffff, 5, 4)
    make.face(BRICK, [[0, 0, 0], [23, 0, 0], [23, 8, 0], [0, 8, 0]], 0x663311)
    make.face(WINDOW, [[1, .5, .1], [11, .5, .1], [11, 7.5, .1], [1, 7.5, .1]], 0xffffff)
    make.box(STEEL, 5.8, 6.2, .5, 7.5, .1, .2, 0x444444)
  }), () => '')
  const { body } = encodeManifest(data)
  const { rooms, reflections, fixtures, floors } = decodeManifest(body)
  const pane = (room, u) => reflections[layerBytes * room + ((4 * probeRows + probeRows / 2) * probeSize + u) * 4 + 3]
  assert.equal(rooms.length, 2)
  assert.equal(pane(0, 0), 0)
  assert.equal(pane(0, 32), 255)
  assert.equal(pane(0, 48), 0)
  assert.equal(pane(1, 32), 0)
  assert.equal(fixtures.length, 1)
  const grid = lampGrid([0, 0, 23, 8], fixtures, rooms)
  while (grid.advance()) {}
  assert.deepEqual([...grid.book.image.data.slice(32, 39)], [13, 0, 0, 0, 23, 8, 8])
  assert.ok(grid.cells.image.data.every(id => id <= 1))
  const map = probeMap(rooms, reflections)
  assert.equal(map.image.depth, 2)
  assert.equal(map.image.data.buffer, floors.buffer)
  assert.notEqual(map.image.data.buffer, body.buffer)
  assert.equal(probeMap([], new Uint8Array()), null)
  assert.throws(() => decodeManifest(body.subarray(0, -layerBytes)), /reflection/)
  assert.throws(() => bake([], [[0, 0, 0, 0, 1, 1]]), /positive/)
  map.dispose()
})

test('floor shade follows local heights and the orientation of shared and built furniture', () => {
  const data = compile(group => group('skin', function hall({ make, light }) {
    light.room([-5, 7, -4, 5, 11, 4])
    light.room([-5, 11, -4, 5, 16, 4])
    make.box(BRICK, -5, 5, 6.8, 7, -4, 4, 0x555555)
    make.box(STEEL, -3.3, -2.7, 7, 7.9, -.3, .3, 0x888888)
    make.place('trestle', [2, 7, 0], .76, 0, 1, { yaw: Math.PI / 2 })
  }), () => '')
  const { rooms, floors } = decodeManifest(encodeManifest(data).body)
  const [width, height] = floorSize(rooms)
  const sample = (x, z) => floors[Math.floor((z + 4) * height / 8) * width + Math.floor((x + 5) * width / 10)]
  assert.equal(sample(0, 3), 255)
  assert.ok(sample(-3, 0) < sample(-2.6, 0))
  assert.ok(sample(-2.6, 0) < sample(-2, 0))
  assert.ok(sample(2, .93) < sample(2.93, 0))
  assert.ok(floors.subarray(width * height).every(value => value === 255))
  const texture = shadeMap(rooms, floors)
  assert.equal(texture.image.data, floors)
  assert.equal(texture.image.depth, 2)
  assert.throws(() => shadeMap(rooms, floors.subarray(1)), /floor shading/)
  texture.dispose()
})

test('the two hose turns and the access cover have clearance for the rubber jacket', () => {
  const path = drainLoop()
  const samples = []
  for (let i = 1; i < path.length; i++) for (let j = 0; j < 10; j++)
    samples.push(path[i - 1].map((a, k) => a + (path[i][k] - a) * j / 10))
  for (const [i, [x, y, z]] of samples.entries()) {
    assert.ok(Math.hypot(x, y - 2.09) > .41 || z > 1.61)
    for (let j = i + 60; j < samples.length; j++) {
      const [u, v, w] = samples[j]
      assert.ok(Math.hypot(x - u, y - v, z - w) > .072)
    }
  }
})
