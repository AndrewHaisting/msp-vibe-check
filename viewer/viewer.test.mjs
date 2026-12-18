import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { buildScene } from '../scene/build.mjs'
import { serve } from './server.mjs'

test('only the self-contained page is served', async (t) => {
  const server = await serve()
  t.after(() => server.close())
  const response = await fetch(server.url)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('cache-control'), /no-store/)
  const html = await response.text()
  for (const type of ['webp', 'avif', 'jpeg']) {
    assert.ok(html.includes('data:image/' + type + ';base64,'), type)
  }
  assert.ok(html.includes('three.js authors'))
  assert.ok(html.includes('MN_CentralMissRiver_4_B22'))
  assert.ok(!html.includes('THREE_LICENSE'))
  assert.ok(!html.includes('<iframe'))
  for (const path of ['/scene/', '/history.json', '/report/', '/.git/config']) {
    assert.equal((await fetch(server.url + path)).status, 404)
  }
  assert.equal((await fetch(server.url, { method: 'POST' })).status, 405)
})

// Hold back just the last chart. The scene should get all the way to
// rendering before that image arrives, without revealing a partial world.
test('the river can prepare during transfer but waits for the complete flight', async (t) => {
  const html = await buildScene()
  const tail = html.lastIndexOf('<img hidden')
  assert.ok(tail > html.indexOf('</script>'))
  let finish
  const partial = createServer((request, response) => {
    if (request.url !== '/') return response.writeHead(404).end()
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    finish = () => response.end(html.slice(tail))
    response.write(html.slice(0, tail))
  })
  await new Promise((resolve) => partial.listen(0, '127.0.0.1', resolve))
  t.after(() => partial.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    // Simulate the older GPUs which cannot take the 6144-wide sky.
    const parameter = gl.getParameter
    gl.getParameter = function (key) {
      return key === this.MAX_TEXTURE_SIZE ? 4096 : parameter.call(this, key)
    }
    const upload = gl.texSubImage2D
    gl.texSubImage2D = function (...args) {
      const image = args.at(-1)
      if (image?.naturalWidth === 1536 && image.naturalHeight === 384) window.smallSky = true
      return upload.apply(this, args)
    }
    const draw = gl.drawElements
    gl.drawElements = function (...args) {
      if (window.smallSky) window.drew = true
      return draw.apply(this, args)
    }
  })
  await page.goto('http://127.0.0.1:' + partial.address().port, { waitUntil: 'commit' })
  await page.waitForFunction(() => window.drew)
  assert.ok(await page.locator('canvas').isHidden())
  assert.ok(await page.locator('#controls').evaluate((c) => c.hidden))
  finish()
  await page.locator('nav').waitFor()
  assert.ok(await page.locator('#controls').evaluate((c) => !c.hidden))
  assert.ok(await page.locator('canvas').isVisible())
  assert.ok(
    await page.evaluate(() =>
      [...document.images].every((img) => img.complete && img.naturalWidth),
    ),
  )
})

async function open(t, options, init) {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  // Freeze the environment so a change in the image requires input.
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('request', (request) => {
    if (request.url() !== server.url + '/') errors.push(request.url().slice(0, 90))
  })
  t.after(() => assert.deepEqual(errors, []))
  if (init) await page.addInitScript(init)
  await page.goto(server.url)
  await page.locator('nav').waitFor()
  return page
}

// Sample the world away from the controls and pointer-lock crosshair.
const scene = (page) => page.screenshot({ clip: { x: 40, y: 140, width: 280, height: 200 } })
const nextFrame = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  )

test('day/night changes the scene, keyboard flight and captured look move the camera', async (t) => {
  const page = await open(t, { viewport: { width: 1280, height: 720 } })
  assert.equal(await page.locator('nav [data-light]:visible').count(), 2)
  assert.ok(await page.getByRole('button', { name: 'Fly up' }).isVisible())
  await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const link = gl.linkProgram
    window.lateLinks = 0
    gl.linkProgram = (...args) => {
      window.lateLinks++
      return link.apply(gl, args)
    }
  })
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
  // A first look upstream used to link a new shader on the return flight.
  await page.evaluate(async () => {
    for (let i = 0; i < 13; i++) {
      document.dispatchEvent(new MouseEvent('mousemove', { movementX: -175 }))
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
  })
  await nextFrame(page)
  assert.equal(await page.evaluate(() => window.lateLinks), 0)
})

test('the atmospheric rim stays near Earth on a portrait trip into space', async (t) => {
  const page = await open(
    t,
    {
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'no-preference',
    },
    // Feed the real flight loop its longest supported frame interval.
    // This keeps the test short without bypassing any part of the climb.
    () => {
      const frame = window.requestAnimationFrame.bind(window)
      let last = -1,
        tick = performance.now()
      window.requestAnimationFrame = (callback) =>
        frame((now) => {
          if (last !== now) {
            tick += 80
            last = now
          }
          callback(tick)
        })
    },
  )
  await page.getByRole('button', { name: 'Fly up' }).tap()
  await page.getByRole('button', { name: 'Pause' }).waitFor()
  await page.getByRole('button', { name: 'Fly up' }).waitFor()
  assert.equal(await page.locator('#altitude span:first-child').innerText(), '18,000 km')
  const [top, center, bottom] = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const source = document.querySelector('canvas')
        const thumbnail = document.createElement('canvas')
        thumbnail.width = 18
        thumbnail.height = 36
        const ctx = thumbnail.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        requestAnimationFrame(() => {
          ctx.drawImage(source, 0, 0, 18, 36)
          function mean(y) {
            const data = ctx.getImageData(3, y, 12, 4).data
            return data.reduce((sum, x, i) => (i % 4 === 3 ? sum : sum + x), 0) / (12 * 4 * 3)
          }
          resolve([mean(3), mean(16), mean(29)])
        })
      }),
  )
  assert.ok(top < 22 && bottom < 22 && center > 45, JSON.stringify({ top, center, bottom }))
})

test('choose a height, pause, pan and come back to the identical river on touch', async (t) => {
  const page = await open(t, {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const original = await scene(page)
  await page.locator('#altitude').tap()
  await page.getByRole('button', { name: /Hennepin Bridge/ }).tap()
  const play = page.locator('#play')
  await page.waitForFunction(() => parseFloat(document.querySelector('#altitude').innerText) > 5)
  await play.tap()
  await page.getByRole('button', { name: 'Resume' }).waitFor()
  const held = await scene(page)
  assert.ok(!original.equals(held))
  await nextFrame(page)
  assert.ok(held.equals(await scene(page)))
  await play.tap()
  await page.getByRole('button', { name: 'Fly up' }).waitFor()
  assert.equal(await page.locator('#altitude span:first-child').innerText(), '45 m')
  await page.mouse.move(226, 350)
  await page.mouse.down()
  await page.mouse.move(107, 294)
  await page.mouse.up()
  await page.locator('#follow').waitFor()
  await page.getByRole('button', { name: 'Return to river' }).tap()
  await page.getByRole('button', { name: 'Pause' }).waitFor()
  await page.getByRole('button', { name: 'Fly up' }).waitFor()
  await nextFrame(page)
  assert.equal(await page.locator('#altitude span:first-child').innerText(), '1.85 m')
  assert.ok(original.equals(await scene(page)))
})

test('manual controls interrupt the trip and the height list can close without flying', async (t) => {
  const page = await open(t, { viewport: { width: 1024, height: 640 } })
  await page.locator('#altitude').click()
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#stops').isHidden())
  await page.keyboard.press('f')
  await page.getByRole('button', { name: 'Pause' }).waitFor()
  await page.keyboard.down('w')
  await nextFrame(page)
  await page.keyboard.up('w')
  await page.getByRole('button', { name: 'Fly up' }).waitFor()
  const held = await scene(page)
  await nextFrame(page)
  assert.ok(held.equals(await scene(page)))
  await page.keyboard.press('h')
  assert.ok(await page.locator('.dock').isHidden())
  await page.mouse.click(251, 201)
  assert.ok(await page.locator('.dock').isVisible())
  assert.ok(await page.evaluate(() => !document.pointerLockElement))
})

test('touch stick moves the camera and releases on cancellation', async (t) => {
  const page = await open(t, {
    viewport: { width: 390, height: 780 },
    hasTouch: true,
    isMobile: true,
  })
  const pad = page.locator('.fly-pad')
  const box = await pad.boundingBox()
  assert.equal(await page.locator('.fly-lift button:visible').count(), 2)
  const start = await scene(page)
  const client = await page.context().newCDPSession(page)
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + 4 }],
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

test('restoring WebGL redraws the same night view with reduced motion', async (t) => {
  const page = await open(t, { viewport: { width: 1024, height: 640 } })
  await page.getByRole('button', { name: 'Night' }).click()
  await page.mouse.move(640, 300)
  await page.mouse.wheel(0, -180)
  await page.keyboard.down('d')
  await nextFrame(page)
  await page.keyboard.up('d')
  await nextFrame(page)
  const before = await page.screenshot()
  const notice = page.locator('#notice')
  await page.locator('canvas').evaluate((canvas) => {
    const context = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
    window.restore = () => context.restoreContext()
    context.loseContext()
  })
  await notice.waitFor({ state: 'visible' })
  assert.match(await notice.innerText(), /paused/i)
  await nextFrame(page)
  await page.evaluate(() => window.restore())
  await notice.waitFor({ state: 'hidden' })
  await nextFrame(page)
  assert.ok(before.equals(await page.screenshot()))
  await page.getByRole('button', { name: 'Day' }).click()
  await nextFrame(page)
  assert.ok(!before.equals(await page.screenshot()))
})

test('a high-density phone can rotate and return to the same river opening', async (t) => {
  const portrait = { width: 390, height: 844 }
  const page = await open(t, {
    viewport: portrait,
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  })
  const canvas = page.locator('canvas')
  const original = await scene(page)
  for (const size of [{ width: 844, height: 390 }, portrait]) {
    await page.setViewportSize(size)
    await nextFrame(page)
    const dimensions = await canvas.evaluate((c) => [
      c.clientWidth,
      c.clientHeight,
      c.width,
      c.height,
    ])
    assert.deepEqual(dimensions, [
      size.width,
      size.height,
      Math.floor(1.35 * size.width),
      Math.floor(1.35 * size.height),
    ])
  }
  assert.ok(original.equals(await scene(page)))
})

test('preview serves the same prebuilt scene with gzip or identity encoding', async (t) => {
  const server = await serve({ preview: true })
  t.after(() => server.close())
  const get = (encoding) => fetch(server.url, { headers: { 'Accept-Encoding': encoding } })
  const raw = await get('identity')
  assert.equal(raw.headers.get('content-encoding'), null)
  const html = await raw.text()
  assert.ok(html.includes('MN_CentralMissRiver_4_B22'))
  assert.equal(Buffer.byteLength(html), server.sizes.raw)
  const compressed = await get('br, gzip')
  assert.equal(compressed.headers.get('content-encoding'), 'gzip')
  assert.equal(compressed.headers.get('vary'), 'Accept-Encoding')
  assert.equal(Number(compressed.headers.get('content-length')), server.sizes.gzip)
  assert.ok(server.sizes.gzip < server.sizes.raw)
  assert.ok((await compressed.text()) === html)
  const disabled = await get('gzip;q=0, *;q=1')
  assert.equal(disabled.headers.get('content-encoding'), null)
  await disabled.body.cancel()
})
