import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { serve } from './server.mjs'
import { stairs } from './fixtures/stairwell.mjs'
import { viewpoints } from '../performance/views.mjs'
import { scenario } from '../performance/scenarios.mjs'
import { heading, origin } from '../scene/places/tyler/frame.js'
import { streetHeight } from '../scene/places/tyler/ground.js'

const route = [[-51.5, 3], [-51.5, -34.5], [-56.7, -34.5], [-56.7, -95.7], [-45.7, -95.7], [-45.7, -97.3], [-31, -97.3]]

function sample(path, stride) {
  const points = []
  const c = Math.cos(heading), s = Math.sin(heading)
  for (let k = 1; k < path.length; k++) {
    const [x, z] = path[k - 1], [u, v] = path[k]
    const count = Math.ceil(Math.hypot(u - x, v - z) / stride)
    for (let i = k === 1 ? 0 : 1; i <= count; i++) {
      const a = x + (u - x) * i / count, b = z + (v - z) * i / count
      const floor = a >= -46.78 && b < -88.24 ? 15.31 : streetHeight(a, b)
      points.push([origin[0] + c * a + s * b, floor + 1.64, origin[1] - s * a + c * b])
    }
  }
  return points
}

async function open(t, catalog, viewport) {
  const server = await serve({ preview: true, journal: true, catalog })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport })
  const faults = []
  page.on('pageerror', e => faults.push(e.message))
  page.on('console', msg => { if (msg.type() === 'error') faults.push(msg.text()) })
  await page.goto(server.url)
  await page.waitForFunction(() => Boolean(window.riverBench))
  t.after(() => assert.deepEqual(faults, []))
  return page
}

test('a level camera can walk from Tyler Street through the patio, into the taproom and back out', async t => {
  const page = await open(t)
  const round = route.concat(route.slice(0, -1).reverse())
  for (const stride of [.033, .2, .96]) {
    const samples = sample(round, stride)
    const result = await page.evaluate(async points => {
      const { renderer, world, view } = window.riverBench
      renderer.setAnimationLoop(null)
      const p = view.camera.position.fromArray(points[0])
      await world.districts.prepare(p)
      const prev = p.clone()
      const heights = []
      for (const [x, , z] of points) {
        prev.copy(p)
        p.set(x, p.y, z)
        world.constrain(p, prev)
        heights.push(p.y)
      }
      return heights
    }, samples)
    for (const [i, [, y]] of samples.entries())
      assert.ok(Math.abs(result[i] - y) < .002, 'step ' + i + ' at stride ' + stride + ', expected ' + y + ', got ' + result[i])
  }
})

test('the compiled stairwell supports a walk up, below ground, back out and away', async t => {
  const page = await open(t, scenario([stairs]))
  const result = await page.evaluate(async () => {
    const { renderer, world, view } = window.riverBench
    renderer.setAnimationLoop(null)
    const p = view.camera.position, last = p.clone()
    const c = Math.cos(.32), s = Math.sin(.32)
    function move(x, z) {
      last.copy(p)
      p.set(-512 + c * x + s * z, p.y, -2048 - s * x + c * z)
      world.constrain(p, last)
    }
    p.set(-512, 14, -2048)
    await world.districts.prepare(p)
    const visits = []
    for (const z of [0, 4]) {
      p.y = 11.64
      move(-7, z)
      for (let i = -70; i <= 55; i++) move(i / 10, z)
      const top = p.y
      view.look(.32, -.12, 60)
      world.update(0, true)
      world.render(view.camera, true)
      for (let i = 55; i >= -70; i--) move(i / 10, z)
      visits.push([top, p.y])
    }
    await world.districts.prepare(p.set(-2400, 40, -130))
    return { visits, active: world.districts.mounted.stairwell }
  })
  assert.deepEqual(result.visits.map(row => row.map(v => +v.toFixed(5))), [[14.84, 11.64], [8.44, 11.64]])
  assert.equal(result.active, false)
})

test('walk from the parkway up both Post Office flights and back down to the same ground', async t => {
  const page = await open(t)
  const result = await page.evaluate(async () => {
    const { renderer, world, view } = window.riverBench
    renderer.setAnimationLoop(null)
    const eye = view.camera.position, previous = eye.clone()
    const c = Math.cos(.478), s = Math.sin(.478)
    function move(x, z) {
      previous.copy(eye)
      eye.set(144.48 + c * x + s * z, eye.y, 185.39 - s * x + c * z)
      world.constrain(eye, previous)
      return eye.y
    }
    eye.y = 0
    move(-7, -12)
    await world.districts.prepare(eye)
    const start = move(-7, -12)
    const heights = []
    for (let i = -240; i <= -100; i++) heights.push(move(-7, i / 20))
    const steps = []
    for (let i = -140; i <= 205; i++) {
      const y = move(i / 20, -5)
      if (y > heights.at(-1) + .1) steps.push(y)
      heights.push(y)
    }
    const top = eye.y
    for (let i = 205; i >= -140; i--) heights.push(move(i / 20, -5))
    for (let i = -100; i >= -240; i--) heights.push(move(-7, i / 20))
    const highest = Math.max(...heights.map((y, i) => Math.abs(y - (heights[i - 1] ?? start))))
    return { start, top, back: eye.y, steps, highest }
  })
  assert.ok(result.highest < .22, JSON.stringify(result))
  assert.ok(Math.abs(result.top - 10.27) < .002, JSON.stringify(result))
  assert.ok(Math.abs(result.start - result.back) < .002, JSON.stringify(result))
  assert.ok(result.steps.some(y => Math.abs(y - 8.29) < .002))
})

test('probing hidden scenery preserves the Post Office windows on the first frame', async t => {
  const page = await open(t, undefined, { width: 1600, height: 900 })
  const result = await page.evaluate(async ([x, y, z, yaw, pitch]) => {
    const { renderer, world, view } = window.riverBench
    renderer.setAnimationLoop(null)
    const gl = renderer.getContext()
    let queries = 0
    const start = gl.beginQuery.bind(gl)
    gl.beginQuery = (kind, query) => {
      if (kind === gl.ANY_SAMPLES_PASSED) queries++
      return start(kind, query)
    }
    world.update(0, false)
    world.render(view.camera, true)
    await world.prepareMaps({ x, y, z })
    view.look(yaw, pitch, 56)
    const shot = { position: [x, y, z], rotation: view.camera.quaternion.toArray(), fov: 56, night: false }
    const crop = new OffscreenCanvas(209, 85).getContext('2d', { willReadFrequently: true })
    async function facade() {
      await window.journalShot(shot)
      crop.drawImage(renderer.domElement, -698, -392)
      return crop.getImageData(0, 0, 209, 85).data
    }
    const before = await facade(), after = await facade()
    let changes = 0
    for (let i = 0; i < before.length; i += 4) {
      if ([0, 1, 2].some(k => Math.abs(before[i + k] - after[i + k]) > 20)) changes++
    }
    return { changes, queries }
  }, viewpoints['mail-skyline'])
  assert.ok(result.queries > 0, JSON.stringify(result))
  assert.ok(result.changes < 89, JSON.stringify(result))
})
