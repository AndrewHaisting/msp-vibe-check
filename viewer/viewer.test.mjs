import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { buildScene, instrument } from './scene.mjs'
import { serve } from './server.mjs'

test('the scene builds once and rejects source it does not recognize', async () => {
  const [a, b] = await Promise.all([buildScene(), buildScene()])
  assert.equal(a, b)
  assert.throws(() => instrument('new render path'), /adapter needs an update/)
})

test('the server offers only the page and its one scene', async t => {
  const server = await serve()
  t.after(() => server.close())
  const status = async path => (await fetch(server.url + path)).status
  assert.equal(await status('/'), 200)
  assert.equal(await status('/scene/'), 200)
  for (const path of ['/scene/5bc9c073dcd49e8a5df677b2382a4e7b9350cc07', '/history.json', '/report/', '/.git/config'])
    assert.equal(await status(path), 404)
})

test('the lightweight viewer opens at the river with only a day/night toggle', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(60_000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(server.url)
  await page.waitForSelector('iframe[style*="visible"]')
  const read = () => page.evaluate(() => document.querySelector('iframe').contentWindow.riverViewer.read())
  assert.deepEqual((await read()).position, [13.2, 1.85, 141])
  assert.equal(await page.locator('#dock button').count(), 2)
  assert.equal(await page.locator('#dock [aria-pressed=true]').getAttribute('data-light'), 'afternoon')

  await page.keyboard.press('n')
  assert.equal((await read()).light, 'afternoon')
  await page.click('#dock [data-light=night]')
  assert.equal((await read()).light, 'night')
  await page.click('#dock [data-light=afternoon]')
  assert.equal((await read()).light, 'afternoon')

  // Minecraft-style vertical flight: Space rises and Shift descends.
  const y = async () => (await read()).position[1]
  const start = await y()
  await page.keyboard.down('Space')
  await page.waitForTimeout(400)
  await page.keyboard.up('Space')
  const high = await y()
  assert.ok(high > start + 2)
  await page.keyboard.down('Shift')
  await page.waitForTimeout(400)
  await page.keyboard.up('Shift')
  assert.ok(await y() < high - 2)
  assert.deepEqual(errors, [])
})

test('touch devices get a thumb stick and rise/descend buttons', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  page.setDefaultTimeout(60_000)
  await page.goto(server.url)
  const frame = await (await page.waitForSelector('iframe[style*="visible"]')).contentFrame()
  const pad = frame.locator('.fly-pad')
  await pad.waitFor()
  assert.ok(await pad.isVisible())
  const read = () => frame.evaluate(() => window.riverViewer.read())
  const start = await read()
  // Drive the stick directly: a real multi-touch drag needs a native touch stream.
  await frame.evaluate(async () => {
    const pad = document.querySelector('.fly-pad')
    const r = pad.getBoundingClientRect()
    const at = (type, dy) => pad.dispatchEvent(new PointerEvent(type, {
      pointerId: 3, pointerType: 'touch', bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 + dy,
    }))
    at('pointerdown', -30)
    await new Promise(resolve => setTimeout(resolve, 400))
    at('pointerup', -30)
  })
  const end = await read()
  assert.ok(Math.hypot(...end.position.map((v, i) => v - start.position[i])) > 1)
  assert.equal(await frame.locator('.fly-lift button').count(), 2)
})

async function open(t, options = {}) {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, ...options })).newPage()
  page.setDefaultTimeout(60_000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(server.url)
  const frame = await (await page.waitForSelector('iframe[style*="visible"]')).contentFrame()
  return { page, frame, errors, read: () => frame.evaluate(() => window.riverViewer.read()) }
}

test('touch controls stay hidden on desktop until the first touch', async t => {
  const { frame } = await open(t)
  const visible = () => Promise.all(['.fly-pad', '.fly-lift'].map(s => frame.locator(s).isVisible()))
  assert.deepEqual(await visible(), [false, false])
  await frame.evaluate(() => document.querySelector('canvas').dispatchEvent(
    new PointerEvent('pointerdown', { pointerId: 5, pointerType: 'touch', button: 2 })))
  assert.deepEqual(await visible(), [true, true])
})

test("the scene's old shortcuts leave the camera where the user flew", async t => {
  const { page, read } = await open(t)
  await page.keyboard.down('w')
  await page.waitForTimeout(300)
  await page.keyboard.up('w')
  await page.waitForTimeout(100)
  const { position } = await read()
  for (const key of ['1', '2', '3', 'f', 'Escape']) {
    await page.keyboard.press(key)
    assert.deepEqual((await read()).position, position)
  }
})

test('captured mouse look keeps turning while a button is held', async t => {
  const { page, frame, errors, read } = await open(t)
  await page.mouse.click(640, 300)
  await frame.waitForFunction(() => document.pointerLockElement)
  const { yaw, fov } = await read()
  // Locked pointers keep the same client position and only report deltas.
  await frame.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const at = { pointerId: 1, pointerType: 'mouse', bubbles: true, clientX: 640, clientY: 300 }
    canvas.dispatchEvent(new PointerEvent('pointerdown', { ...at, button: 0 }))
    for (let i = 0; i < 5; i++) {
      canvas.dispatchEvent(new PointerEvent('pointermove', { ...at, movementX: 20 }))
      canvas.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 640, clientY: 300, movementX: 20 }))
    }
    canvas.dispatchEvent(new PointerEvent('pointerup', { ...at, button: 0 }))
  })
  const expected = 100 * Math.min(2.4, fov / 14) / 720
  const turned = (await read()).yaw - yaw
  assert.ok(Math.abs(turned - expected) < 1e-6, `turned ${turned}, expected ${expected} at ${fov} degrees`)
  assert.deepEqual(errors, [])
})

test('keyboard and stick sprint independently', async t => {
  const { frame, read } = await open(t, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true })
  const speed = async () => {
    const a = (await read()).position, start = Date.now()
    await new Promise(resolve => setTimeout(resolve, 300))
    const b = (await read()).position
    return Math.hypot(...b.map((v, i) => v - a[i])) / (Date.now() - start) * 1000
  }
  const stick = type => frame.evaluate(type => {
    const pad = document.querySelector('.fly-pad'), r = pad.getBoundingClientRect()
    pad.dispatchEvent(new PointerEvent(type, { pointerId: 3, pointerType: 'touch',
      clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 - 60 }))
  }, type)
  const key = type => frame.evaluate(type => window.dispatchEvent(new KeyboardEvent(type, { key: 'w' })), type)
  await stick('pointerdown')
  await key('keydown')
  await key('keyup')
  assert.ok(await speed() > 18, 'tapping W keeps the stick sprint')
  await key('keydown')
  await key('keyup')
  await key('keydown')
  await stick('pointerup')
  assert.ok(await speed() > 18, 'releasing the stick keeps the W sprint')
  await key('keyup')
})
