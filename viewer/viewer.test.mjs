import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { serve } from './server.mjs'

test('only the self-contained page is served', async t => {
  const server = await serve()
  t.after(() => server.close())
  const response = await fetch(server.url)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('cache-control'), /no-store/)
  const html = await response.text()
  assert.ok(html.includes('data:image/webp;base64,'))
  assert.ok(!html.includes('<iframe'))
  for (const path of ['/scene/', '/history.json', '/report/', '/.git/config']) {
    assert.equal((await fetch(server.url + path)).status, 404)
  }
  assert.equal((await fetch(server.url, { method: 'POST' })).status, 405)
})

async function open(t, options) {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  // Freeze the environment so a change in the image requires input.
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  t.after(() => assert.deepEqual(errors, []))
  await page.goto(server.url)
  await page.locator('nav').waitFor()
  return page
}

// Sample the world away from the controls and pointer-lock crosshair.
const scene = page => page.screenshot({ clip: { x: 40, y: 140, width: 280, height: 200 } })
const nextFrame = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))

test('day/night changes the scene, keyboard flight and captured look move the camera', async t => {
  const page = await open(t, { viewport: { width: 1280, height: 720 } })
  assert.equal(await page.locator('button:visible').count(), 2)
  const day = await scene(page)
  await page.getByRole('button', { name: 'Night' }).click()
  await nextFrame(page)
  const night = await scene(page)
  assert.ok(!night.equals(day))
  await page.getByRole('button', { name: 'Day' }).click()
  await nextFrame(page)
  assert.ok(day.equals(await scene(page)))

  await page.keyboard.down('Space')
  await nextFrame(page)
  await page.keyboard.up('Space')
  const raised = await scene(page)
  assert.ok(!day.equals(raised))
  await page.mouse.click(640, 300)
  await page.waitForFunction(() => document.pointerLockElement)
  await page.mouse.move(700, 300)
  await nextFrame(page)
  assert.ok(!raised.equals(await scene(page)))
})

test('touch stick moves the camera and releases on cancellation', async t => {
  const page = await open(t, { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true })
  const pad = page.locator('.fly-pad')
  const box = await pad.boundingBox()
  assert.equal(await page.locator('.fly-lift button:visible').count(), 2)
  const start = await scene(page)
  const client = await page.context().newCDPSession(page)
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + 4 }],
  })
  await page.locator('.fly-pad.fast').waitFor()
  await nextFrame(page)
  await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
  await page.locator('.fly-pad.on').waitFor({ state: 'hidden' })
  const moved = await scene(page)
  assert.ok(!start.equals(moved))
  await nextFrame(page)
  assert.ok(moved.equals(await scene(page)))
})
