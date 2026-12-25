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

async function open(t, options) {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  // Freeze the environment so a change in the image requires input.
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('request', request => {
    if (request.url() !== server.url + '/') errors.push(request.url().slice(0, 90))
  })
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
  for (const name of ['Free flight', 'River', 'Lift off', 'Walk', 'Day', 'Night'])
    assert.ok(await page.getByRole('button', { name, exact: true }).isVisible(), name)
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

test('restoring WebGL redraws the same night view with reduced motion', async t => {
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
  await page.locator('canvas').evaluate(canvas => {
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

test('a high-density phone can rotate and return to the same river opening', async t => {
  const portrait = { width: 390, height: 844 }
  const page = await open(t, { viewport: portrait, deviceScaleFactor: 3, hasTouch: true, isMobile: true })
  const canvas = page.locator('canvas')
  const original = await scene(page)
  for (const size of [{ width: 844, height: 390 }, portrait]) {
    await page.setViewportSize(size)
    await nextFrame(page)
    const dimensions = await canvas.evaluate(c => [c.clientWidth, c.clientHeight, c.width, c.height])
    assert.deepEqual(dimensions, [
      size.width, size.height, Math.floor(1.25 * size.width), Math.floor(1.25 * size.height),
    ])
  }
  assert.ok(original.equals(await scene(page)))
})

test('preview serves the same prebuilt scene with gzip or identity encoding', async t => {
  const server = await serve({ preview: true })
  t.after(() => server.close())
  const get = encoding => fetch(server.url, { headers: { 'Accept-Encoding': encoding } })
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
  assert.ok(await compressed.text() === html)
  const disabled = await get('gzip;q=0, *;q=1')
  assert.equal(disabled.headers.get('content-encoding'), null)
  await disabled.body.cancel()
})

test('geometry starts during transfer and the river waits for the last image', async t => {
  const server = await serve({ preview: true })
  t.after(() => server.close())
  const html = await (await fetch(server.url)).text()
  const marker = '<script>riverImages.get("sprays.webp")'
  const at = html.indexOf(marker)
  assert.ok(at > 0)
  const end = html.indexOf('</script>', at)
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route(server.url + '/', route => route.fulfill({
    contentType: 'text/html',
    body: html.slice(0, at) + html.slice(end + '</script>'.length),
  }))
  // The first use of WebGL precedes the delayed foliage atlas.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl2') window.webglStarted = true
      return original.call(this, type, ...args)
    }
  })
  await page.goto(server.url)
  await nextFrame(page)
  assert.equal(await page.evaluate(() => window.webglStarted), true)
  assert.equal(await page.locator('#controls').isVisible(), false)
  assert.match(await page.locator('#notice').innerText(), /loading/i)
  await page.addScriptTag({ content: html.slice(at + '<script>'.length, end) })
  await page.locator('nav').waitFor()
  assert.equal(await page.locator('#notice').isVisible(), false)
  assert.deepEqual(errors, [])
})

test('a paused landmark survives phone rotation and manual steering takes over the tour', async t => {
  const portrait = { width: 390, height: 844 }
  const page = await open(t, { viewport: portrait, hasTouch: true, isMobile: true })
  const visit = async id => {
    await page.click('#routes')
    await page.selectOption('#places', id)
    await nextFrame(page)
  }
  await visit('short')
  const river = await scene(page)
  await page.setViewportSize({ width: 844, height: 390 })
  await nextFrame(page)
  const rotated = await scene(page)
  await visit('short')
  assert.ok(rotated.equals(await scene(page)))
  await page.setViewportSize(portrait)
  await nextFrame(page)
  assert.ok(river.equals(await scene(page)))
  await page.keyboard.press('r')
  await nextFrame(page)
  assert.ok(!river.equals(await scene(page)))
  await page.keyboard.press(']')
  await page.locator('#stop').waitFor()
  await page.keyboard.down('d')
  await nextFrame(page)
  await page.keyboard.up('d')
  assert.ok(await page.locator('#stop').isHidden())
  const paused = await scene(page)
  await nextFrame(page)
  assert.ok(paused.equals(await scene(page)))
})

test('walk, turn, take off and land at the same spot without resetting the lights', async t => {
  const page = await open(t, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await page.click('[data-light=night]')
  await page.click('#walk')
  await page.locator('#turn').waitFor()
  const path = await scene(page)
  await page.click('#turn')
  await nextFrame(page)
  assert.ok(!path.equals(await scene(page)))
  await page.keyboard.press('r')
  await nextFrame(page)
  assert.ok(path.equals(await scene(page)))
  await page.keyboard.down('e')
  await nextFrame(page)
  await page.keyboard.up('e')
  assert.ok(await page.locator('#turn').isHidden())
  await page.keyboard.press('g')
  await page.locator('#turn').waitFor()
  assert.ok(path.equals(await scene(page)))
  await page.keyboard.press(']')
  await page.locator('#stop').waitFor()
  assert.ok(await page.locator('#turn').isHidden())
  assert.equal(await page.getAttribute('[data-light=night]', 'aria-pressed'), 'true')
})

test('a paused ascent, free look, day change and descent return to the same ripple', async t => {
  const page = await open(t, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const river = await scene(page)
  await page.tap('#altitude')
  await page.tap('#stops button:nth-child(2)')
  await page.waitForFunction(() => parseFloat(document.querySelector('#altitude span').textContent) > 8)
  await page.tap('#play')
  await page.getByRole('button', { name: 'Resume' }).waitFor()
  const paused = await scene(page)
  assert.ok(!paused.equals(river))
  await nextFrame(page)
  assert.ok(paused.equals(await scene(page)))
  await page.tap('#play')
  await page.getByRole('button', { name: 'Lift off', exact: true }).waitFor()
  assert.equal(await page.textContent('#altitude span'), '45 m')
  await page.mouse.move(160, 250)
  await page.mouse.down()
  await page.mouse.move(270, 305)
  await page.mouse.up()
  await page.locator('#follow').waitFor()
  const away = await scene(page)
  await page.tap('[data-light=night]')
  assert.ok(!away.equals(await scene(page)))
  await page.tap('#river')
  await page.locator('#river').waitFor({ state: 'hidden' })
  assert.equal(await page.textContent('#altitude span'), '1.85 m')
  assert.equal(await page.getAttribute('[data-light=night]', 'aria-pressed'), 'true')
  await page.tap('[data-light=afternoon]')
  await nextFrame(page)
  assert.ok(river.equals(await scene(page)))
})

test('the climb remembers a step across the footway and a turn under Hennepin', async t => {
  const page = await open(t, { viewport: { width: 1280, height: 720 } })
  await page.evaluate(() => { location.hash = 'walk' })
  await page.locator('#turn').waitFor()
  await page.keyboard.press('r')
  await page.keyboard.down('d')
  await nextFrame(page)
  await page.keyboard.up('d')
  await nextFrame(page)
  const nearWall = await scene(page)
  await page.keyboard.press('u')
  await page.waitForFunction(() => parseFloat(document.querySelector('#altitude span').textContent) > 24)
  await page.keyboard.press('b')
  await page.locator('#turn').waitFor()
  assert.ok(nearWall.equals(await scene(page)))
  await page.keyboard.press('h')
  assert.equal(await page.locator('nav').isVisible(), false)
  await page.mouse.click(350, 450)
  await page.locator('nav').waitFor()
  assert.equal(await page.evaluate(() => !!document.pointerLockElement), false)
})

test('the guides fit a narrow touch viewport and the stops scroll in landscape', async t => {
  const page = await open(t, { viewport: { width: 320, height: 578 }, hasTouch: true, isMobile: true })
  async function inBounds() {
    return page.evaluate(() => {
      const buttons = [...document.querySelectorAll('nav button,#help,#lights button,#actions button,#instruments button')].filter(b => b.offsetWidth)
      return buttons.every(b => {
        const { top, right, left, bottom } = b.getBoundingClientRect()
        return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight &&
          b.contains(document.elementFromPoint((left + right) * .5, (top + bottom) * .5))
      })
    })
  }
  await page.keyboard.press(']')
  await page.locator('#stop').waitFor()
  assert.ok(await inBounds())
  await page.evaluate(() => { location.hash = 'walk' })
  await page.locator('#turn').waitFor()
  assert.ok(await inBounds())
  await page.setViewportSize({ width: 578, height: 320 })
  await nextFrame(page)
  await page.tap('#altitude')
  await page.locator('#stops button:last-child').scrollIntoViewIfNeeded()
  await page.tap('#stops button:last-child')
  await page.getByRole('button', { name: 'Pause' }).waitFor()
  assert.ok(await inBounds())
})

for (const touch of [false, true]) {
  test(`free flight and both guides work far from the river by ${touch ? 'touch' : 'keyboard'}`, async t => {
    const page = await open(t, touch ? {
      viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
    } : { viewport: { width: 1280, height: 720 } })
    const mode = async name => {
      const id = { lift: 'play', river: 'routes', walk: 'walk', free: 'free' }[name]
      await page.locator(`#controls[data-mode="${name}"] nav #${id}[aria-pressed=true]`).waitFor({ timeout: 5000 })
      assert.equal(await page.locator('nav [aria-pressed=true]').count(), 1)
    }
    async function choose(selector, key) {
      if (touch) await page.tap(selector)
      else await page.keyboard.press(key)
    }
    async function leave() {
      await choose('#free', 'x')
      await mode('free')
      await nextFrame(page)
      const stationary = await scene(page)
      await nextFrame(page)
      assert.ok(stationary.equals(await scene(page)))
    }
    await page.evaluate(() => { location.hash = 'earth' })
    await page.locator('#locator').waitFor()
    assert.equal(await page.textContent('#altitude span'), '18,000 km')
    const coordinates = page.locator('#locator span')
    const start = await coordinates.textContent()
    const stick = await page.locator('.fly-pad').boundingBox()
    const client = await page.context().newCDPSession(page)
    if (touch) await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: stick.x + stick.width - 5, y: stick.y + stick.height / 2 }],
    })
    else await page.keyboard.down('d')
    await page.waitForFunction(start => document.querySelector('#locator span').textContent !== start, start)
    if (touch) await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    else await page.keyboard.up('d')
    assert.equal(await page.textContent('#altitude span'), '18,000 km')
    await choose('#play', 'u')
    await mode('lift')
    await page.waitForFunction(() => document.querySelector('#altitude span').textContent !== '18,000 km')
    await leave()
    if (touch) await page.tap('#routes')
    await choose('#upstream', '[')
    await mode('river')
    await leave()
    await choose('#walk', 'g')
    await mode('walk')
    await leave()
    await page.evaluate(() => { location.hash = 'home' })
    await page.locator('#river').waitFor({ state: 'hidden' })
    assert.equal(await page.textContent('#altitude span'), '1.85 m')
  })
}
