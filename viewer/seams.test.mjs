import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { publish } from '../scene/engine/world.mjs'
import { stairs } from './fixtures/stairwell.mjs'
import { serve } from './server.mjs'

async function inspect() {
  const { world, renderer, view } = window.riverBench
  renderer.setAnimationLoop(null)
  const { camera } = view
  const gl = renderer.getContext()
  const { width, height } = renderer.domElement
  const rows = [], sky = []
  const draw = renderer.render
  let root
  renderer.render = function(scene, eye, ...args) {
    if (eye === camera) root = scene
    return draw.call(renderer, scene, eye, ...args)
  }
  const bearing = .32, c = Math.cos(bearing), s = Math.sin(bearing)
  const poses = [
    [0, 14.2, 2.4, 0, -.1],
    [-3.9, 13.6, 0, Math.PI / 2, -.04],
    [0, 23, 3, 0, -1.2],
  ]
  for (const [x, y, z, yaw, pitch] of poses) {
    camera.position.set(-512 + c * x + s * z, y, -2048 - s * x + c * z)
    view.look(yaw - bearing, pitch, 60)
    await world.districts.prepare(camera.position, height * camera.projectionMatrix.elements[5] / 2)
    for (const night of [false, true]) {
      world.update(0, night)
      world.render(camera, true)
      if (!rows.length) {
        const seen = new Set()
        root.traverse(mesh => {
          if (mesh.userData.source?.site !== 'stairwell') return
          const { blockSky, skyExtent } = mesh.userData.inputs
          if (seen.has(blockSky)) return
          seen.add(blockSky)
          const { x, y } = skyExtent.value
          const levels = new Uint8Array(4 * 4 * 4)
          renderer.readRenderTargetPixels(blockSky.value.renderTarget, -2 - x, -2 - y, 4, 4, levels)
          sky.push([...levels])
        })
        renderer.render = draw
      }
      const pixels = new Uint8Array(width * height * 4)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      const parts = []
      for (let i = 0; i < pixels.length; i += 8192) parts.push(String.fromCharCode(...pixels.subarray(i, i + 8192)))
      rows.push(btoa(parts.join('')))
    }
  }
  if (gl.getError() || gl.isContextLost()) throw Error('Invalid WebGL readback')
  return { mounted: world.districts.snapshot().tiles.filter(tile => tile.mounted).length, sky, rows }
}

async function render(browser, width) {
  const packets = new Map()
  const catalog = { ...publish((file, body) => packets.set(file, body), [stairs], undefined, new Map(), width), packets }
  const server = await serve({ catalog, journal: true, preview: true })
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 480, height: 300 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  try {
    await page.goto(server.url)
    await page.waitForFunction(() => Boolean(window.riverBench))
    const data = await page.evaluate(inspect)
    assert.deepEqual(errors, [])
    return { mounted: data.mounted, sky: data.sky, frames: data.rows.map(row => Buffer.from(row, 'base64')) }
  } finally {
    await page.close()
    server.close()
  }
}

function compare(a, b) {
  let changed = 0, total = 0
  assert.equal(a.length, b.length)
  for (let i = 0; i < a.length; i += 4) {
    const delta = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]))
    if (delta > 20) changed++
    total += delta
  }
  return { fraction: changed * 4 / a.length, mean: total * 4 / a.length }
}

test('a lamp, stair flight and sun shadows match inside one tile and across four', async t => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const whole = await render(browser, 193)
  const split = await render(browser, 128)
  assert.equal(whole.mounted, 1)
  assert.equal(split.mounted, 4)
  assert.equal(whole.sky.length, 1)
  assert.equal(split.sky.length, 4)
  assert.ok(new Set(whole.sky[0]).size > 1)
  for (const actual of split.sky) assert.deepEqual(actual, whole.sky[0])
  assert.equal(split.frames.length, 6)
  assert.ok(compare(whole.frames[0], whole.frames[1]).mean > 5)
  const differences = split.frames.map((frame, i) => compare(frame, whole.frames[i]))
  t.diagnostic(JSON.stringify(differences))
  assert.ok(differences.every(row => row.fraction <= .005 && row.mean <= 1), JSON.stringify(differences))
})
