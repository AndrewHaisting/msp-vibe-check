import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'
import { serve } from './server.mjs'

let server, browser
before(async () => {
  server = await serve({ preview: true, journal: true })
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
})
after(async () => {
  await browser?.close()
  server?.close()
})

async function visit(t, options, url = server.url, expected = () => false) {
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options }), errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && !expected(message.text())) errors.push(message.text()) })
  page.on('request', request => { if (!request.url().startsWith(url) && !/^(blob|data):/.test(request.url())) errors.push('outside request ' + request.url()) })
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  await page.goto(url)
  return page
}

async function open(t, options) {
  const page = await visit(t, options)
  await page.locator('#altitude').waitFor()
  await page.waitForFunction(() => window.cityBench)
  await nextFrame(page)
  return page
}

const nextFrame = page => page.evaluate(async () => {
  const pause = () => new Promise(resolve => requestAnimationFrame(resolve))
  for (let calm = 0, n = 0; calm < 4 && n < 900; n++) {
    await pause()
    const { missing, pending, settled } = window.cityBench.engine.status
    calm = missing || pending || !settled ? 0 : calm + 1
  }
})
const scene = page => page.screenshot({ clip: { x: 40, y: 140, width: 280, height: 200 } })
const difference = (page, a, b) => page.evaluate(async images => {
  const [first, second] = await Promise.all(images.map(async data => {
    const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob())
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d')
    context.drawImage(image, 0, 0)
    return context.getImageData(0, 0, image.width, image.height).data
  }))
  return first.reduce((sum, value, i) => sum + Math.abs(value - second[i]), 0) / first.length
}, [a, b].map(image => image.toString('base64')))

const height = page => page.textContent('#altitude span')
const place = page => page.textContent('#locator span')
const openingPlace = '44.98538°N  93.26488°W'

async function hold(page, key, until, value) {
  await page.keyboard.down(key)
  await page.waitForFunction(until, value)
  await page.keyboard.up(key)
  await nextFrame(page)
}
const climbed = () => parseFloat(document.querySelector('#altitude span').textContent) > 8


async function same(page, a, b) {
  const change = await difference(page, a, b)
  assert.ok(change < 1.5, 'mean change per channel ' + change)
}

test('the server exposes the page, its hashed assets and city tiles, and nothing else', async () => {
  const page = await fetch(server.url), html = await page.text()
  assert.match(page.headers.get('cache-control'), /no-store/)
  assert.ok(html.includes('OpenStreetMap'))
  const script = html.match(/src="\.?\/?([^"]+viewer\.js)"/)[1]
  assert.match((await fetch(server.url + '/' + script)).headers.get('cache-control'), /immutable/)
  const tileNames = JSON.parse(readFileSync(server.site.tiles + '/files.json'))
  const tile = await fetch(server.url + '/city/' + tileNames.find(name => name.endsWith('.tile')))
  assert.equal(tile.status, 200)
  assert.match(tile.headers.get('cache-control'), /immutable/)
  for (const path of ['/scene/', '/history.json', '/.git/config', '/city/', '/city/..%2f..%2fpackage.json', '/package.json']) assert.equal((await fetch(server.url + path)).status, 404, path)
  assert.equal((await fetch(server.url, { method: 'POST' })).status, 405)
})

test('failed downloads show a notice, retry and recover without a reload', async t => {
  let broken = true
  const flaky = await serve({ preview: true, journal: true, intercept(path, response) {
    if (!broken || !path.endsWith('.tile')) return false
    response.writeHead(503).end()
    return true
  } })
  t.after(() => flaky.close())
  const page = await visit(t, { viewport: { width: 640, height: 400 } }, flaky.url, text => /503/.test(text))
  await page.waitForFunction(() => /trouble/i.test(document.querySelector('#notice').textContent))
  assert.equal(await page.locator('#controls').isVisible(), false)
  broken = false
  await page.locator('#altitude').waitFor()
  await nextFrame(page)
  assert.equal(await page.locator('#notice').isVisible(), false)
  broken = true
  await page.click('#altitude')
  await page.getByRole('button', { name: 'Livefront' }).click()
  await page.waitForFunction(() => /trouble|loading/i.test(document.querySelector('#notice').textContent) && !document.querySelector('#notice').hidden)
  broken = false
  await page.waitForFunction(() => document.querySelector('#notice').hidden && cityBench.engine.status.sharp)
})

test('repeated trips between neighborhoods stay inside the memory budget', async t => {
  const page = await open(t, { viewport: { width: 448, height: 891 }, hasTouch: true, isMobile: true })
  const { trips, budget, geometries } = await page.evaluate(async () => {
    const { engine, renderer, view, aim, render } = cityBench, { camera } = view, trips = [], geometries = []
    renderer.setAnimationLoop(null)
    engine.settings.memory = 30e6
    for (let trip = 0; trip < 4; trip++) {
      for (const [x, y, z, yaw] of [[13.2, 1.85, 141, .06], [-677, 15.1, -2005, .24], [860, 2.8, -187, .33], [-460, 150, 45, 1.25]]) {
        camera.position.set(x, y, z)
        aim.yaw = yaw
        view.look(yaw, -.1, camera.fov)
        for (let calm = 0, n = 0; calm < 6 && n < 500; n++) {
          render()
          await new Promise(resolve => setTimeout(resolve, 6))
          calm = engine.status.missing || engine.status.pending ? 0 : calm + 1
        }
      }
      trips.push(engine.counts.memory)
      geometries.push(renderer.info.memory.geometries)
    }
    return { trips, geometries, budget: engine.settings.memory }
  })
  assert.ok(Math.max(...trips) < budget * 1.6, trips.join())
  assert.ok(trips[3] < trips[1] * 1.15, trips.join())
  assert.ok(geometries[3] < geometries[1] * 1.15, geometries.join())
})

test('no view draws an invalid pixel, by day or night', async t => {
  const page = await open(t, { viewport: { width: 960, height: 600 } })
  const bad = await page.evaluate(async () => {
    const { engine, renderer, view, aim, render, setTime, hours } = cityBench, { camera } = view, bad = []
    renderer.setAnimationLoop(null)
    const draw = renderer.render.bind(renderer)
    let film
    renderer.render = (scene, eye) => {
      if (renderer.getRenderTarget()?.samples) film = renderer.getRenderTarget()
      draw(scene, eye)
    }
    for (const time of ['day', 'night']) for (const [x, y, z, yaw, pitch] of [[13.2, 1.85, 141, .06, .05], [20.2, 4.85, 141, .18, .05], [-677, 15.1, -2005, .24, .07], [867, 5.8, -187, .45, -.08], [881, 11.8, -187, .69, -.08], [-453, 43, 45, 1.37, -.2], [-460, 150, 45, 1.25, -.5], [-677, 400, -1500, 2.2, -.45]]) {
      setTime(hours[time])
      camera.position.set(x, y, z)
      aim.yaw = yaw
      view.look(yaw, pitch, camera.fov)
      for (let calm = 0, n = 0; calm < 4 && n < 500; n++) {
        render()
        await new Promise(resolve => setTimeout(resolve, 6))
        calm = engine.status.missing || engine.status.pending ? 0 : calm + 1
      }
      const pixels = new Uint16Array(film.width * film.height * 4)
      renderer.readRenderTargetPixels(film, 0, 0, film.width, film.height, pixels)
      if (pixels.some(value => (value & 0x7c00) === 0x7c00)) bad.push([time, x, y, z].join())
    }
    return bad
  })
  assert.deepEqual(bad, [])
})

test('a browser without reversed depth falls back to the tuned near plane', async t => {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 }, reducedMotion: 'reduce' }), errors = []
  t.after(() => page.close())
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.addInitScript(() => {
    const get = WebGL2RenderingContext.prototype.getExtension
    WebGL2RenderingContext.prototype.getExtension = function (name) { return name === 'EXT_clip_control' ? null : get.call(this, name) }
  })
  await page.goto(server.url)
  await page.waitForFunction(() => window.cityBench)
  await nextFrame(page)
  const shown = async () => ({ picture: await scene(page), deep: await page.evaluate(() => cityBench.engine.deep), near: await page.evaluate(() => cityBench.camera.near) })
  const plain = await shown()
  const usual = await open(t, { viewport: { width: 640, height: 400 } })
  assert.equal(plain.deep, false)
  assert.ok(plain.near > .08)
  assert.deepEqual(await usual.evaluate(() => [cityBench.engine.deep, cityBench.camera.near]), [true, .04])
  await same(page, plain.picture, await scene(usual))
  assert.deepEqual(errors, [])
})

test('a graphics reset brings back the same night view', async t => {
  const page = await open(t, { viewport: { width: 1024, height: 640 } })
  await page.getByRole('button', { name: 'Night' }).click()
  await page.mouse.move(640, 300)
  await page.mouse.wheel(0, -180)
  await hold(page, 'Space', climbed)
  const before = await scene(page), standing = [await height(page), await place(page)]
  await page.locator('canvas').evaluate(canvas => {
    window.reset = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
    window.reset.loseContext()
  })
  await page.locator('#notice').waitFor({ state: 'visible' })
  assert.match(await page.locator('#notice').innerText(), /paused/i)
  await Promise.all([page.waitForEvent('load'), page.evaluate(() => setTimeout(() => window.reset.restoreContext(), 50))])
  await page.locator('#altitude').waitFor()
  await page.waitForFunction(() => window.cityBench)
  await nextFrame(page)
  assert.deepEqual([await height(page), await place(page)], standing)
  await same(page, before, await scene(page))
})

test('a journal shot waits for a distant neighborhood and leaves the visitor in place', async t => {
  const page = await open(t, { viewport: { width: 640, height: 360 } })
  const before = await height(page)
  const shot = await page.evaluate(async () => {
    const { image, view } = await window.journalShot({ position: [-664.99, 15, -1995.01], night: true })
    return { bytes: image.length, night: view.night, missing: cityBench.engine.status.missing }
  })
  assert.ok(shot.bytes > 20000 && shot.night && !shot.missing)
  assert.equal(await height(page), before)
})

test('day/night changes the scene, keyboard flight and captured look move the camera', async t => {
  const page = await open(t, { viewport: { width: 1280, height: 720 } })
  for (const name of ['1.85 m', 'Day', 'Night', 'Controls'])
    assert.ok(await page.getByRole('button', { name, exact: true }).isVisible(), name)
  const day = await scene(page)
  await page.getByRole('button', { name: 'Night' }).click()
  await nextFrame(page)
  const night = await scene(page)
  assert.ok(await difference(page, night, day) > 8)
  await page.getByRole('button', { name: 'Day' }).click()
  await nextFrame(page)
  await same(page, day, await scene(page))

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
  await same(page, moved, await scene(page))
})

test('teleporting returns to the opening view and keeps the lights', async t => {
  const page = await open(t, { viewport: { width: 1280, height: 720 } })
  await page.click('[data-light=night]')
  await nextFrame(page)
  const opening = await scene(page)
  assert.equal(await place(page), openingPlace)
  for (const choose of [
    async () => {
      await page.click('#altitude')
      await page.getByRole('button', { name: 'Grain Belt sign' }).click()
    },
    async () => {
      await page.keyboard.press('t')
      await page.keyboard.press('Enter')
    },
    () => page.keyboard.press('Home'),
  ]) {
    await hold(page, 'Space', climbed)
    await hold(page, 'd', openingPlace => document.querySelector('#locator span').textContent !== openingPlace, openingPlace)
    await page.mouse.move(640, 300)
    await page.mouse.wheel(0, -180)
    await nextFrame(page)
    assert.ok(!opening.equals(await scene(page)))
    await choose()
    assert.ok(await page.locator('#teleport').isHidden())
    await page.waitForFunction(() => document.querySelector('#altitude span').textContent === '1.85 m')
    await nextFrame(page)
    assert.equal(await place(page), openingPlace)
    await same(page, opening, await scene(page))
  }
  assert.equal(await page.getAttribute('[data-light=night]', 'aria-pressed'), 'true')
})

test('climbing leaves the view where the visitor pointed it', async t => {
  const page = await open(t, { viewport: { width: 1280, height: 720 } })
  const bearing = () => page.locator('#locator svg').evaluate(arrow => arrow.style.transform)
  const before = await bearing()
  await page.keyboard.down('f')
  await hold(page, 'Space', () => document.querySelector('#altitude span').textContent.endsWith('km'))
  await page.keyboard.up('f')
  assert.equal(await bearing(), before)
  assert.match(await place(page), /^\d+\.\d\d°N  \d+\.\d\d°W$/)
})

test('opening the menu frees a captured mouse and stops a held key', async t => {
  const page = await open(t, { viewport: { width: 1280, height: 720 } })
  await page.mouse.click(640, 300)
  await page.waitForFunction(() => document.pointerLockElement)
  await page.keyboard.down('Space')
  await page.waitForFunction(climbed)
  await page.keyboard.down('w')
  await page.keyboard.press('t')
  await page.locator('#teleport').waitFor()
  await page.waitForFunction(() => !document.pointerLockElement)
  await page.keyboard.down('w')
  await page.waitForTimeout(150)
  const stopped = [await height(page), await place(page)]
  await page.waitForTimeout(250)
  assert.deepEqual([await height(page), await place(page)], stopped)
  await page.keyboard.up('w')
  await page.keyboard.up('Space')
  await page.keyboard.press('t')
  assert.ok(await page.locator('#teleport').isHidden())
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'CANVAS')
  await page.keyboard.press('t')
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#teleport').isHidden())
  await page.keyboard.press('h')
  assert.equal(await page.locator('#altitude').isVisible(), false)
  await page.mouse.click(350, 450)
  await page.locator('#altitude').waitFor()
  assert.equal(await page.evaluate(() => Boolean(document.pointerLockElement)), false)
})

test('the controls and both sheets fit narrow and landscape phones', async t => {
  const page = await open(t, { viewport: { width: 320, height: 578 }, hasTouch: true, isMobile: true })
  const reachable = selector => page.evaluate(selector =>
    [...document.querySelectorAll(selector)].filter(b => b.offsetWidth).every(b => {
      const { top, right, left, bottom } = b.getBoundingClientRect()
      return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight &&
        b.contains(document.elementFromPoint((left + right) * .5, (top + bottom) * .5))
    }), selector)
  for (const size of [{ width: 320, height: 578 }, { width: 578, height: 320 }]) {
    await page.setViewportSize(size)
    await nextFrame(page)
    assert.ok(await reachable('#help,#lights button,#altitude,.fly-pad,.fly-lift button'))
    await page.tap('#altitude')
    const stops = page.locator('#places button')
    assert.ok(await stops.count() > 1)
    for (const stop of await stops.all()) {
      await stop.scrollIntoViewIfNeeded()
      await stop.tap({ trial: true })
    }
    await stops.last().tap()
    await page.waitForFunction(() => document.querySelector('#altitude span').textContent === '79 m')
    await page.tap('#altitude')
    await stops.first().tap()
    await page.waitForFunction(() => document.querySelector('#altitude span').textContent === '1.85 m')
    await page.tap('#help')
    await page.locator('#dismiss').scrollIntoViewIfNeeded()
    assert.ok(await reachable('#dismiss'))
    await page.tap('#dismiss')
  }
})

test('the date and time sheet moves the sun and the seasons', async t => {
  const page = await open(t)
  await page.keyboard.press('c')
  await page.click('[data-sun=sunset]')
  assert.match(await page.textContent('#where-sun'), /^Sun \d° up in the west$/)
  const slide = (id, value) => page.locator(id).fill(String(value))
  await slide('#time-of-day', 23 * 60)
  assert.equal(await page.textContent('#where-sun'), 'Sun below the horizon')
  assert.equal(await page.getAttribute('[data-light=night]', 'aria-pressed'), 'true')
  await slide('#time-of-day', 13 * 60)
  await slide('#day-of-year', 355)
  assert.match(await page.textContent('#when'), /^December 21 at 1:00/)
  assert.match(await page.textContent('#where-sun'), /^Sun 2[01]° up in the south$/)
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#daylight').isHidden())
})
