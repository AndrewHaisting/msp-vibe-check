import { atStone, bays, railSection } from '../scene/geography/stone-track.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { buildScene, compileCity } from '../scene/build.mjs'
import { serve } from './server.mjs'

test('standalone builds embed both skies and the server exposes only viewer assets', async t => {
  const server = await serve()
  t.after(() => server.close())
  const response = await fetch(server.url)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('cache-control'), /no-store/)
  const html = await response.text()
  const standalone = await buildScene()
  assert.ok(!standalone.includes('riverBench'))
  assert.ok((await buildScene({ journal: true })).includes('riverBench'))
  for (const id of ['sky.avif', 'sky.jpg']) {
    assert.ok(standalone.includes('riverImages.get("' + id + '")'))
    assert.ok(!html.includes('riverImages.get("' + id + '")'))
    const name = html.match(new RegExp('[a-f0-9]{16}-sky[.]' + id.split('.')[1]))[0]
    const asset = await fetch(server.url + '/' + name)
    assert.equal(asset.headers.get('content-type'), id === 'sky.jpg' ? 'image/jpeg' : 'image/avif')
    assert.equal((await asset.arrayBuffer()).byteLength, Number(asset.headers.get('content-length')))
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
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.origin !== server.url || !/^\/(?:[a-f0-9]{16}-(?:sky\.(?:avif|jpg)|(?:meridian|lamps|clouds|earth|night)\.avif|(?:gravel|leafy_grass|wood_chip_path|concrete_floor_03|red_brick_03_diff|sprays|rusty_metal_02_diff|concrete_wall_007_diff)\.webp|(?:mesh|pattern|tile|distant|ground|survey|room|ink|opening)\.bin))?$/.test(url.pathname))
      errors.push(request.url().slice(0, 90))
  })
  t.after(() => assert.deepEqual(errors, []))
  await page.goto(server.url)
  await page.locator('#altitude').waitFor()
  await settled(page)
  return page
}

const settled = page => page.locator('canvas[data-settled]').waitFor()
async function scene(page) {
  await settled(page)
  return page.screenshot({ clip: { x: 40, y: 140, width: 280, height: 200 } })
}
const nextFrame = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))

test('day/night changes the scene, keyboard flight and captured look move the camera', async t => {
  const page = await open(t, { viewport: { width: 1280, height: 720 } })
  for (const name of ['1.85 m', 'Day', 'Night', 'Controls'])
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
  await settled(page)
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
  await settled(page)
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

test('a small texture limit fetches only the fallback sky', async t => {
  const server = await serve({ preview: true })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const get = WebGL2RenderingContext.prototype.getParameter
    WebGL2RenderingContext.prototype.getParameter = function (key) {
      return key === this.MAX_TEXTURE_SIZE ? 4096 : get.call(this, key)
    }
  })
  const images = []
  page.on('request', request => {
    if (request.resourceType() === 'image' && !request.url().endsWith('.webp')) images.push(request.url())
  })
  await page.goto(server.url)
  await page.locator('#altitude').waitFor()
  assert.equal(images.length, 1)
  assert.match(images[0], /-sky\.jpg$/)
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
  await page.locator('#altitude').waitFor()
  assert.equal(await page.locator('#notice').isVisible(), false)
  assert.deepEqual(errors, [])
})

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
    assert.ok(opening.equals(await scene(page)))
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

async function livefront() {
  const packets = new Map()
  const catalog = await compileCity((key, body) => packets.set(key, body))
  const { origin: [x, z] } = catalog.sites.find(site => site.id === 'tyler')
  const tiles = catalog.tiles.filter(tile => tile.layers.includes('tyler'))
  const center = tiles.find(({ clip: [u, v, w, h] }) => x >= u && x < w && z >= v && z < h)
  const server = await serve({ preview: true, journal: true, catalog: { ...catalog, packets } })
  const url = tile => new URL(tile.url, server.url).href
  return { server, urls: new Set(tiles.map(url)), root: url(center) }
}

test('Livefront requests each tile once on demand and direct journal shots wait for it', async t => {
  const { server, urls, root } = await livefront()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 640, height: 360 } })
  const modules = []
  page.on('request', request => {
    if (urls.has(request.url())) modules.push(request.url())
  })
  await page.goto(server.url)
  await page.waitForFunction(() => window.journalShot !== undefined)
  assert.equal(modules.length, 0)
  const shot = await page.evaluate(async () => {
    const result = await window.journalShot({ position: [-664.99, 10, -1995.01], night: true })
    return { loaded: window.riverBench.world.districts.mounted.tyler, night: result.view.night }
  })
  assert.deepEqual(shot, { loaded: true, night: true })
  await page.keyboard.press('Home')
  await page.waitForFunction(() => !window.riverBench.world.districts.mounted.tyler)
  await page.click('#altitude')
  await page.getByRole('button', { name: 'Livefront' }).click()
  await page.waitForFunction(() => window.riverBench.world.districts.mounted.tyler)
  assert.ok(modules.includes(root))
  assert.ok(modules.length > 4)
  assert.equal(modules.length, new Set(modules).size)
})

test('a failed manifest keeps the view usable, supports retry at rest and releases on Home', async t => {
  const server = await serve({ preview: true, journal: true })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 640, height: 360 } })
  let offline = true
  await page.route('**/*-tile.bin', route => offline ? route.abort() : route.continue())
  await page.goto(server.url)
  await page.waitForFunction(() => window.riverBench)
  await page.click('#altitude')
  await page.getByRole('button', { name: 'Livefront' }).click()
  await page.getByText('Loading nearby detail…').waitFor()
  const retry = page.getByRole('button', { name: 'Retry' })
  await retry.waitFor()
  assert.equal(await page.evaluate(() => window.riverBench.world.districts.mounted.tyler), false)
  await page.click('[data-light=night]')
  offline = false
  await retry.click()
  await page.waitForFunction(() => window.riverBench.world.districts.mounted.tyler)
  await page.locator('#stream').waitFor({ state: 'hidden' })
  await page.keyboard.press('Home')
  await page.waitForFunction(() => !window.riverBench.world.districts.mounted.tyler)
  assert.equal(await page.getAttribute('[data-light=night]', 'aria-pressed'), 'true')
})

test('the first turn toward the promenade uses prepared pavement and fence programs', async t => {
  const server = await serve({ preview: true, journal: true })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 640, height: 360 } })
  const messages = []
  page.on('console', message => {
    if (/GL_INVALID|WebGL:|Shader Error/.test(message.text())) messages.push(message.text())
  })
  await page.goto(server.url)
  await page.waitForFunction(() => window.riverBench)
  const result = await page.evaluate(async () => {
    const { renderer, world, view } = window.riverBench
    renderer.setAnimationLoop(null)
    const gl = renderer.getContext()
    const before = renderer.info.programs.slice()
    const errors = [gl.getError()]
    const { camera } = view
    for (const [x, y, z, yaw] of [[13.2, 1.85, 141, .094], [210, 3.6, 135, -1.5], [79, 14.4, 155, 1]]) {
      camera.position.set(x, y, z)
      view.look(yaw, 0, 56)
      await world.districts.prepare(camera.position, renderer.domElement.height * camera.projectionMatrix.elements[5] / 2,
        undefined, camera)
      world.update(0, x === 79)
      world.render(camera, true)
      errors.push(gl.getError())
    }
    const names = ['netting', 'paving', 'parkRoad', 'riverWalk']
    return {
      errors, missing: names.filter(name => !before.some(p => p.name === name)),
      late: renderer.info.programs.filter(p => !before.includes(p) && names.includes(p.name)).map(p => p.name),
    }
  })
  assert.deepEqual(messages, [])
  assert.deepEqual(result, { errors: [0, 0, 0, 0], missing: [], late: [] })
})

test('material mips keep the camera usable and retry restores the gravel', async t => {
  const server = await serve({ preview: true, journal: true })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 640, height: 360 } })
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const upload = gl.texSubImage2D
    window.materials = []
    const decode = window.createImageBitmap
    const images = new WeakSet()
    window.createImageBitmap = async (...args) => {
      const image = await decode(...args)
      if (args[0]?.type === 'image/webp') images.add(image)
      return image
    }
    gl.texSubImage2D = function (...args) {
      const image = args.at(-1)
      if (images.has(image)) window.materials.push([image.width, image.height])
      return upload.apply(this, args)
    }
  })
  let attempts = 0
  await page.route('**/*-gravel.webp', route => ++attempts <= 3
    ? route.fulfill({ contentType: 'image/webp', body: 'invalid' }) : route.continue())
  await page.goto(server.url)
  await page.waitForFunction(() => window.riverBench)
  const retry = page.getByRole('button', { name: 'Retry' })
  await retry.waitFor()
  assert.equal(attempts, 3)
  assert.ok(await page.locator('#controls:not([hidden]) #altitude').isVisible())
  assert.equal(await page.locator('canvas[data-settled]').count(), 0)
  const before = await height(page)
  await hold(page, 'e', level => document.querySelector('#altitude span').textContent !== level, before)
  await retry.click()
  await settled(page)
  assert.equal(attempts, 4)
  const uploads = await page.evaluate(() => window.materials)
  assert.equal(uploads.length, 8)
  assert.ok(uploads.some(([width, height]) => width === 768 && height === 768))
})

test('global imagery waits for ascent, survives a brief landing and leaves after a long stop', async t => {
  const server = await serve({ preview: true, journal: true })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 640, height: 360 } })
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const upload = gl.texSubImage2D
    const seen = new WeakSet()
    const flight = new WeakSet(), textures = new Set()
    const decode = window.createImageBitmap
    window.createImageBitmap = async (...args) => {
      const image = await decode(...args)
      if (args[0]?.type === 'image/avif') flight.add(image)
      return image
    }
    const remove = gl.deleteTexture
    window.droppedMaps = 0
    gl.deleteTexture = function (texture) {
      if (textures.delete(texture)) window.droppedMaps++
      return remove.call(this, texture)
    }
    window.reuploads = []
    window.strips = []
    gl.texSubImage2D = function (...args) {
      const image = args.at(-1)
      if (flight.has(image)) textures.add(this.getParameter(this.TEXTURE_BINDING_2D))
      if (image instanceof ImageBitmap && image.width === 4096 && image.height === 4096)
        window.strips.push(args.slice(2, 6))
      if (image instanceof HTMLImageElement && image.src.startsWith('data:image/avif;')) {
        if (seen.has(image)) window.reuploads.push(image.width)
        seen.add(image)
      }
      return upload.apply(this, args)
    }
  })
  const requests = []
  page.on('request', request => {
    const name = request.url().match(/-(clouds|earth|night|lamps|meridian)\.avif$/)
    if (name) requests.push(name[1])
  })
  await page.goto(server.url)
  await page.waitForFunction(() => window.journalShot)
  const shoot = y => page.evaluate(y => window.journalShot({ position: [0, y, 0] }).then(shot => shot.image.length), y)
  await shoot(1.85)
  assert.equal(requests.length, 0)
  await shoot(400)
  assert.deepEqual(requests.sort(), ['lamps', 'meridian'])
  const strips = await page.evaluate(() => window.strips)
  assert.ok(strips.length > 1)
  let next = 0
  for (const [x, y, width, height] of strips) {
    assert.deepEqual([x, y, width], [0, next, 4096])
    assert.ok(width * height <= 1048576)
    next += height
  }
  assert.equal(next, 4096)
  assert.ok(await shoot(1000000) > 1000)
  await shoot(1.85)
  await shoot(20000)
  assert.deepEqual(requests.sort(), ['clouds', 'earth', 'lamps', 'meridian', 'night'])
  await shoot(1.85)
  assert.equal(await page.evaluate(() => window.droppedMaps), 0)
  await page.waitForFunction(() => window.droppedMaps === 5, null, { timeout: 8000 })
  assert.ok(await shoot(1.85) > 1000)
  assert.equal(requests.length, 5)
  assert.deepEqual(await page.evaluate(() => window.reuploads), [])
  await shoot(400)
  assert.deepEqual(requests.sort(), ['clouds', 'earth', 'lamps', 'lamps', 'meridian', 'meridian', 'night'])
})

test('changing daylight rebuilds the sky and shadows without moving the eye', async t => {
  const server = await serve({ preview: true, journal: true })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 900, height: 620 }, reducedMotion: 'reduce' })
  await page.goto(server.url)
  await page.waitForFunction(() => window.riverBench)
  const pose = () => page.evaluate(() => {
    const { view: { camera }, aim } = window.riverBench
    return [...camera.position, aim.yaw, aim.pitch, camera.fov]
  })
  await page.click('#altitude')
  await page.getByRole('button', { name: 'Livefront' }).click()
  await page.waitForFunction(() => window.riverBench.world.districts.mounted.tyler)
  const before = await pose()
  await page.click('#help')
  await page.selectOption('#daylight', 'june')
  await page.waitForURL(/sun=june/)
  await page.waitForFunction(() => window.riverBench?.world.districts.mounted.tyler)
  assert.equal(await page.inputValue('#daylight'), 'june')
  assert.ok((await pose()).every((value, i) => Math.abs(value - before[i]) < .00001))
  await page.click('#help')
  await page.fill('#when', '2026-03-08T02:30')
  await page.click('#clock button')
  assert.equal(await page.locator('#when').evaluate(input => input.validity.customError), true)
  await page.fill('#when', '2026-12-21T22:30')
  await page.click('#clock button')
  await page.waitForURL(/when=2026-12-21/)
  await page.waitForFunction(() => window.riverBench?.world.districts.mounted.tyler)
  assert.equal(await page.getAttribute('[data-light="night"]', 'aria-pressed'), 'true')
  assert.equal(await page.inputValue('#when'), '2026-12-21T22:30')
  assert.ok((await pose()).every((value, i) => Math.abs(value - before[i]) < .00001))
})

test('tap batched facades, planting, sign returns, grating and amber glass with one inspector', async t => {
  const server = await serve({ preview: true, journal: true })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1040, height: 720 }, hasTouch: true })
  const warnings = []
  page.on('console', message => {
    if (message.type() === 'error' || message.text().includes('texture units')) warnings.push(message.text())
  })
  await page.goto(server.url)
  await page.waitForFunction(() => window.riverBench)
  for (const [eye, target, builder, detail] of [
    [[-677.38, 15.11, -2005.62], [-675, 16, -2016], /front.js:\d+ · livefront/, /glass/],
    [[-695.31835, 19.3, -2039.14185], [-694.80524, 19.3, -2040.00017], /bulkhead.mjs/, /hardware.glsl/],
    [[-1136.04, 1.99, 59.85], [-1136.04, 1.53, 59.29], /graco\/recipe.mjs:\d+ · island/, /Rudbeckia hirta/],
    [[1105.783032, 48.02, -82.669546], [1105.20597, 46.39, -83.744487], /guthrie\/recipe.mjs:\d+ · guthrie/, /amber.js/],
    [[972.746364, 69.32, -50.992424], [976.155626, 69.35, -51.81494], /mills\/recipe.mjs:\d+ · mills/, /masonry.js/],
    [[817.718731, -11.37, -59.689412], [811.174236, -12, -64.901099], /mill-ruins\/recipe.mjs:\d+ · ruins/, /Tier 1 · box/],
    [[-1122, 2.12, 85], [-1122.61, 1.91, 79.84], /graco\/recipe.mjs:\d+ · floodplain/, /Acer ginnala/],
  ]) {
    await page.evaluate(async ({ eye, target }) => {
      const { world, view: { camera }, renderer } = window.riverBench
      renderer.setAnimationLoop(null)
      camera.position.fromArray(eye)
      camera.lookAt(...target)
      await world.districts.prepare(camera.position)
      world.render(camera, true)
    }, { eye, target })
    await page.keyboard.press('i')
    await page.touchscreen.tap(520, 360)
    const source = await page.locator('#source').innerText()
    assert.match(source, /scene\/places\/[^\s]+:\d+/)
    const snapshot = await page.evaluate(() => window.riverInspect.snapshot())
    assert.ok(snapshot.sites.some(site => site.mounted && site.meshBytes > 0 && site.triangles > 0))
    const hit = await page.evaluate(() => window.riverInspect.pick())
    assert.ok(snapshot.tiles.some(tile => tile.key === hit.tile && tile.layers.includes(hit.site) && tile.mounted && tile.triangles > 0))
    assert.ok(source.includes('Tile ' + hit.tile))
    assert.ok(source.includes('shadow triangles'))
    for (const value of [hit.source, hit.shader, hit.texture]) assert.ok(source.includes(value))
    assert.match(source, builder)
    assert.match(source, detail)
    assert.match(source, /scene\/places\//)
    if (hit.site === 'tyler' || hit.site === 'graco') assert.match(source, /scene\/library\/noise.js/)
    if (source.includes('graco/')) assert.match(source, /Observed nearby/)
    if (source.includes('Acer')) assert.match(source, /scene\/library\/plants.js/)
    await page.keyboard.press('Escape')
    assert.ok(await page.locator('#source').isHidden())
  }
  assert.deepEqual(warnings, [])
})

test('failure during ascent preserves the opening map and retries only missing coverage', async t => {
  const server = await serve({ preview: true, journal: true })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 640, height: 360 } })
  let failed = true, attempts = 0, lamps = 0
  await page.route('**/*-meridian.avif', route => {
    attempts++
    return failed ? route.abort() : route.continue()
  })
  page.on('request', request => { if (request.url().endsWith('-lamps.avif')) lamps++ })
  await page.goto(server.url)
  await page.waitForFunction(() => window.riverBench)
  await page.click('#altitude')
  await page.getByRole('button', { name: 'Nicollet Island', exact: true }).click()
  const retry = page.getByRole('button', { name: 'Retry' })
  await retry.waitFor()
  assert.equal(attempts, 3)
  assert.equal(await page.isVisible('canvas'), true)
  await page.click('[data-light=night]')
  failed = false
  await retry.click()
  await page.locator('#stream').waitFor({ state: 'hidden' })
  assert.equal(attempts, 4)
  assert.equal(lamps, 1)
  await page.evaluate(() => window.riverBench.world.prepareMaps(window.riverBench.view.camera.position))
  assert.equal(await page.getAttribute('[data-light=night]', 'aria-pressed'), 'true')
})

test('restoring a streamed place relights its geometry without downloading the block again', async t => {
  const server = await serve({ preview: true, journal: true })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 800, height: 540 } })
  let requests = 0
  page.on('request', request => { if (/-tile\.bin$/.test(request.url())) requests++ })
  await page.goto(server.url)
  await page.waitForFunction(() => window.journalShot)
  await page.click('#altitude')
  await page.getByRole('button', { name: 'Tyler Street · cage light' }).click()
  const mounted = () => page.waitForFunction(() => {
    const { world } = window.riverBench
    return world.districts.mounted.tyler && world.status.state === 'ready' && world.districts.stats.shadowBytes > 0
  })
  await mounted()
  const before = requests
  assert.ok(before > 4)
  const compare = () => page.evaluate(async () => {
    const { image } = await window.journalShot()
    if (!window.previousImage) window.previousImage = image
    return image === window.previousImage
  })
  await compare()
  await page.evaluate(() => {
    const control = window.riverBench.renderer.getContext().getExtension('WEBGL_lose_context')
    window.restore = () => control.restoreContext()
    control.loseContext()
  })
  await page.locator('#notice').waitFor()
  assert.equal(await page.evaluate(() => window.riverBench.world.districts.mounted.tyler), false)
  await nextFrame(page)
  await page.evaluate(() => window.restore())
  await page.locator('#notice').waitFor({ state: 'hidden' })
  await mounted()
  assert.ok(await compare())
  assert.equal(requests, before)
})

test('a corrupt root page keeps the whole fallback until a retry can replace it', async t => {
  const { server, urls, root } = await livefront()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 960, height: 640 } })
  let attempts = 0, good = 0
  await page.route('**/*-tile.bin', route => {
    const url = route.request().url()
    if (!urls.has(url)) return route.continue()
    if (url === root && ++attempts <= 3)
      return route.fulfill({ contentType: 'application/octet-stream', body: 'incomplete' })
    good++
    return route.continue()
  })
  await page.goto(server.url)
  await page.waitForFunction(() => window.riverBench)
  await page.click('#altitude')
  await page.getByRole('button', { name: 'Livefront' }).click()
  const retry = page.getByRole('button', { name: 'Retry' })
  await retry.waitFor()
  await page.waitForFunction(() => !window.riverBench.world.districts.stats.waiting)
  const mounted = () => page.evaluate(() => window.riverBench.world.districts.mounted.tyler)
  assert.equal(await mounted(), false)
  assert.equal(attempts, 3)
  const before = good
  assert.ok(before > 10)
  await retry.click()
  await page.waitForFunction(() => window.riverBench.world.districts.mounted.tyler)
  assert.equal(attempts, 4)
  assert.equal(good - before, 1)
})

test('local reload restores the moved camera and night lighting', async t => {
  const server = await serve({ preview: true, journal: true })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  await page.goto(server.url + '?sun=june')
  await page.waitForFunction(() => window.riverBench)
  await page.evaluate(() => {
    const { view, aim } = window.riverBench
    view.camera.position.set(-644, 17, -2068)
    aim.zoom = .8
    aim.look(.54, .26)
    document.querySelector('[data-light="night"]').click()
  })
  const read = () => page.evaluate(() => {
    const { view: { camera }, aim } = window.riverBench
    return [camera.position.toArray(), aim.yaw, aim.pitch, camera.fov,
      document.querySelector('[data-light="night"]').getAttribute('aria-pressed')]
  })
  const before = await read()
  await page.reload()
  await page.waitForFunction(() => window.riverBench)
  assert.deepEqual(await read(), before)
})

test('unloading the park leaves the same shared cap on the west end of Stone Arch', async t => {
  const server = await serve({ preview: true, journal: true })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const requests = []
  page.on('request', request => requests.push(request.url()))
  await page.goto(server.url)
  await page.waitForFunction(() => window.riverBench)
  const { point, width } = atStone(0)
  const { center, h } = railSection(0, bays[1])
  const west = point(width - center, h + .033)
  const result = await page.evaluate(async ([x, y, z]) => {
    const { world, view: { camera }, renderer } = window.riverBench
    renderer.setAnimationLoop(null)
    async function visit(eye, target) {
      camera.position.set(...eye)
      camera.lookAt(...target)
      await world.districts.prepare(camera.position)
      world.render(camera, true)
      const sites = window.riverInspect.snapshot().sites.filter(site => site.admitted)
      return Object.fromEntries(sites.map(site => [site.id, site.resources.find(r => r.model === 'postCap' && !r.tier)?.url]))
    }
    const shared = await visit([981, 2.5, -609], [968, 2, -614])
    const westBank = await visit([x - 140, y + 2, z + 80], [x, y, z])
    const alone = await visit([x, y + .52, z + .1], [x, y, z])
    const hit = window.riverInspect.pick()
    return { shared, westBank, alone, hit }
  }, west)
  const url = result.shared['stone-arch']
  assert.ok(url)
  assert.equal(result.shared['bluff-park'], url)
  assert.equal(result.westBank['bluff-park'], undefined)
  assert.equal(result.westBank['stone-arch'], url)
  assert.equal(result.alone['stone-arch'], url)
  assert.equal(result.alone['bluff-park'], undefined)
  assert.equal(result.hit.model, 'postCap')
  assert.equal(result.hit.shader, 'scene/library/painted-steel.glsl')
  assert.deepEqual(result.hit.users.sort(), ['bluff-park', 'stone-arch'])
  assert.equal(requests.filter(path => path.endsWith(url.slice(1))).length, 1)
})
