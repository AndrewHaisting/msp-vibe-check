import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { serve } from './server.mjs'
import { scenario } from '../performance/scenarios.mjs'
import { definePlace } from '../scene/places/define.mjs'
import { PLAIN } from '../scene/library/mason.js'
import { projectionBook } from '../scene/library/part-light.js'

test('fixture projections are shared until the last receiver leaves, with distinct models and orientations kept apart', () => {
  const book = projectionBook()
  const settings = { emitter: [0, 0, .1, .02] }
  const get = (angle = .3, url = 'cage') => book.acquire(angle, settings, [{ url }])
  const a = get(), b = get(), c = get(0), d = get(.3, 'bulb')
  assert.equal(a.shading, b.shading)
  assert.notEqual(a.shading, c.shading)
  assert.notEqual(a.shading, d.shading)
  a.release()
  const e = get()
  assert.equal(e.shading, b.shading)
  for (const handle of [b, c, d, e]) handle.release()
  const again = get()
  assert.notEqual(again.shading, b.shading)
  again.release()
})

function panel(id, x, color) {
  return definePlace({ id, origin: [x, -2048], floor: 16, extent: [-3, -4, 6, 8] }, {
    skin({ make, light }) {
      make.box(PLAIN, -2.7, 2.7, 16, 22, -.2, 0, 0xaaaaaa)
      light.lamp([0, 19, 1], color, 30, 3, [0, 0, -1])
    },
  })
}

test('consecutive draws with the same material keep the red and blue lamps on their own walls', async t => {
  const catalog = scenario([panel('red', -515, 0xff0000), panel('blue', -509, 0x0000ff)])
  const server = await serve({ preview: true, journal: true, catalog })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 800, height: 540 } })
  const issues = []
  page.on('pageerror', e => issues.push(e.message))
  page.on('console', msg => {
    if (msg.type() === 'error' || msg.text().includes('texture units')) issues.push(msg.text())
  })
  await page.goto(server.url)
  await page.waitForFunction(() => Boolean(window.riverBench))
  const report = await page.evaluate(async () => {
    const { renderer, world, view } = window.riverBench
    renderer.setAnimationLoop(null)
    const { camera } = view
    camera.position.set(-512, 19, -2038)
    view.look(0, 0, 56)
    await world.districts.prepare(camera.position)
    const shaders = new Set(), draws = new Set(), canvas = renderer.domElement
    const send = renderer.renderBufferDirect
    const orders = []
    renderer.renderBufferDirect = function(eye, scene, geometry, material, object, group) {
      if (eye === camera && object.userData.source?.surface === 'skin') {
        draws.add(object.userData.source.site)
        orders.at(-1).push(object.userData.source.site)
        shaders.add(material.id)
      }
      return send.apply(this, arguments)
    }
    const gl = renderer.getContext()
    function pixel(x) {
      const v = camera.position.clone().set(x, 19, -2048).project(camera)
      const data = new Uint8Array(4)
      gl.readPixels(Math.floor((1 + v.x) * canvas.width / 2), Math.floor(canvas.height / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, data)
      return [...data]
    }
    const samples = []
    for (const x of [-513, -511]) {
      camera.position.x = x
      view.look((x + 512) * .06, 0, 56)
      for (const night of [true, false, true]) {
        orders.push([])
        world.update(0, night)
        world.render(camera, true)
        if (night) samples.push([pixel(-515), pixel(-509)])
      }
    }
    return { samples, orders, materials: shaders.size, draws: [...draws].sort(), glError: gl.getError() }
  })
  assert.equal(report.glError, 0)
  assert.deepEqual(issues, [])
  assert.equal(report.materials, 1)
  assert.deepEqual(report.draws, ['blue', 'red'])
  assert.notEqual(report.orders[0][0], report.orders.at(-1)[0])
  for (const [left, right] of report.samples) {
    assert.ok(left[0] > left[2] + 40, left.join(' '))
    assert.ok(right[2] > right[0] + 40, right.join(' '))
  }
})
