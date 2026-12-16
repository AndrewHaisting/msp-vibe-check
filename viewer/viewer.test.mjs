import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright-core'
import { history, isDocsCommit, branch, instrument, buildScene, baseline } from './history.mjs'
import { serve } from './server.mjs'

const commits = await history()
const [first, second] = commits
const latest = commits.at(-1)

test('history excludes docs and keeps the other commits in branch order', async () => {
  assert.equal(latest.sha, '5bc9c073dcd49e8a5df677b2382a4e7b9350cc07')
  assert.ok(first.sha.startsWith(baseline))
  const range = execFileSync('git', ['log', '--format=%H %s', '--reverse', '--topo-order',
    baseline + '^..' + latest.sha], { encoding: 'utf8' })
  const expected = range.trim().split('\n').filter(line => !line.includes(' docs(river):')).map(line => line.slice(0, 40))
  assert.deepEqual(commits.map(c => c.sha), expected)
  assert.equal(await history(commits), commits)
  assert.ok(isDocsCommit('docs: update the journal'))
  assert.ok(isDocsCommit('docs(river): add an example'))
  assert.ok(!isDocsCommit('feat(river): add docs links'))
  assert.ok(commits.every(c => c.time && c.subject && c.author))
  assert.ok(branch.startsWith('river/'))
  assert.throws(() => instrument('new render path'), /adapter needs an update/)
})

test('identical scenes share the same build', async () => {
  assert.equal(await buildScene('a2d5b57'), await buildScene('a13ebc5'))
})

test('local endpoint accepts only commits from its history and recognized presets', async t => {
  const server = await serve({ getHistory: async () => [first] })
  t.after(() => server.close())
  const status = async path => (await fetch(server.url + path)).status
  assert.equal(await status('/scene/' + second.sha), 404)
  assert.equal(await status('/scene/' + first.sha + '?view=invalid'), 400)
  assert.equal(await status('/.git/config'), 404)
  assert.equal(await status('/scene/' + first.sha), 200)
})

test('Chrome can review history, stay on a commit as new ones arrive, and keep a live pose', async t => {
  let available = [first, second, latest]
  const server = await serve({ getHistory: async () => available })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(30_000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const key = value => page.keyboard.press(value)
  const ready = sha => page.waitForSelector('iframe:not([inert])[style*="visible"][data-sha="' + sha + '"]')
  // Shorten only the history poll interval so the test can simulate a long review.
  await page.addInitScript(() => {
    if (window !== top) return
    const schedule = window.setTimeout
    window.setTimeout = (fn, delay, ...args) => schedule(fn, delay === 15_000 ? 300 : delay, ...args)
  })
  const read = () => page.evaluate(() => document.querySelector('iframe:not([inert])').contentWindow.riverViewer.read())
  await page.goto(server.url)
  await ready(first.sha)
  assert.equal(await page.getAttribute('#before', 'aria-pressed'), 'true')
  assert.deepEqual(await page.locator('[data-view]').allTextContents(), ['Bridge', 'River', 'Underneath'])
  const initial = await read()
  assert.equal(initial.framing, 'evening')
  const click = id => page.locator('#' + id).click()
  const visible = id => page.locator('#' + id).isVisible()
  const toggleHistory = async () => {
    await click('settings')
    await click('full-history')
  }
  assert.ok(await visible('compare') && !await visible('timeline'))
  assert.ok(!await visible('report'))
  await click('settings')
  assert.equal(await page.locator('#camera > :first-child').getAttribute('href'), './report/')
  assert.ok(await page.getByRole('link', { name: 'Read the full report' }).isVisible())
  assert.equal(await page.locator('#camera > :last-child #pov-label').textContent(), 'POV')
  await click('full-history')
  assert.ok(await visible('compare') && await visible('timeline') && !await visible('commits'))
  assert.equal((await page.innerText('#chooser')).trim(), 'original prototype')
  await click('chooser')
  assert.equal(await page.locator('.entry .pick').last().innerText(), 'original prototype')
  assert.equal(await page.locator('#why').count(), 0)
  const links = page.locator('.entry .decision')
  assert.deepEqual(await links.evaluateAll(nodes => nodes.map(a => a.hash)), ['#journal', '#sign', '#baseline'])
  assert.match(await links.first().innerText(), /Browse the journal/)
  assert.match(await links.nth(1).innerText(), /See why Astra did this/)
  const headline = 'Rebuild the grain belt sign from measured enamel and steel parts'
  const row = page.locator('.pick').nth(1)
  assert.equal(await row.locator('b').textContent(), headline)
  assert.equal(await row.locator('code').textContent(), 'feat(river)')
  await row.click()
  await ready(second.sha)
  assert.ok(await visible('commits'))
  assert.equal(await page.locator('.entry[aria-current=true]').getAttribute('data-sha'), second.sha)
  const selected = () => page.locator('#compare [aria-pressed=true]').allTextContents()
  assert.deepEqual(await selected(), [])
  assert.equal(await page.locator('#compare').evaluate(el => getComputedStyle(el, '::before').content), 'none')
  await click('after')
  await ready(latest.sha)
  assert.deepEqual(await selected(), ['After'])
  assert.ok(await visible('timeline'))
  await click('before')
  await ready(first.sha)
  assert.deepEqual(await selected(), ['Before'])
  await key('ArrowRight')
  await ready(second.sha)
  assert.deepEqual(await selected(), [])
  await toggleHistory()
  await ready(first.sha)
  assert.ok(await visible('compare') && !await visible('timeline'))
  await key('ArrowRight')
  await ready(latest.sha)
  await click('before')
  await ready(first.sha)
  await click('after')
  await ready(latest.sha)
  await toggleHistory()
  const checkFinal = async () => {
    assert.equal(await page.textContent('#endpoint'), 'Final')
    for (const id of ['endpoint', 'subject', 'hash', 'count', 'time']) assert.ok(await visible(id), id)
    assert.equal(await page.textContent('#hash'), latest.sha.slice(0, 7))
    assert.equal(await page.textContent('#count'), '3 of 3')
    assert.equal((await page.textContent('#subject')).toLowerCase(), latest.subject.split(': ')[1])
  }
  await checkFinal()
  assert.equal(await page.textContent('#prev'), '←Previous')
  assert.equal(await page.textContent('#next'), '→Next')
  await click('chooser')
  await checkFinal()
  assert.equal(await page.locator('.entry[aria-current=true] .final').textContent(), 'Final')
  await key('Escape')
  await checkFinal()
  await click('chooser')
  await page.fill('#query', second.sha.slice(0, 7))
  assert.equal(await page.locator('.entry').count(), 1)
  await key('Enter')
  await ready(second.sha)
  assert.equal(await page.locator('#subject').textContent(), headline)
  assert.ok(!await visible('endpoint'))
  // Simulate a new tip without creating a real branch or touching either checkout.
  available = [first, second, latest, commits[2]]
  await key('n')
  await page.waitForFunction(() => document.querySelector('#count').textContent === '2 of 4')
  assert.equal(await page.locator('#hash').textContent(), second.sha.slice(0, 7))
  await key('ArrowRight')
  await ready(latest.sha)
  await key('f')
  assert.equal((await read()).framing, 'evening')
  await page.mouse.move(540, 300)
  await page.mouse.down()
  await page.mouse.move(635, 320, { steps: 4 })
  await page.mouse.up()
  await page.mouse.wheel(0, 200)
  await page.keyboard.down('w')
  await page.waitForTimeout(220)
  await page.keyboard.up('w')
  const before = await read()
  assert.equal(before.light, 'night')
  const pickerTheme = () => page.locator('#dock, #camera, #timeline, #lighting').evaluateAll(
    nodes => nodes.map(node => getComputedStyle(node).colorScheme))
  assert.deepEqual(await pickerTheme(), Array(4).fill('dark'))
  assert.ok(before.yaw !== 0 && before.pitch !== 0 && before.zoom !== 1)
  await key('Home')
  await ready(first.sha)
  const comparePose = async () => {
    const after = await read()
    assert.deepEqual(after.position, before.position)
    assert.equal(after.light, before.light)
    assert.ok(Math.abs(after.fov - before.fov) < 1e-8)
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(after.rotation[i] - before.rotation[i]) < 1e-8)
  }
  await comparePose()
  await key('End')
  await ready(commits[2].sha)
  await key('ArrowLeft')
  await ready(latest.sha)
  await comparePose()
  await key('Home')
  await ready(first.sha)
  await key('Escape')
  await comparePose()
  await key('m')
  assert.ok(await page.frameLocator('iframe').locator('#sample').isHidden())
  assert.equal(await page.locator('#menu, #reset').count(), 0)
  await key('2')
  assert.deepEqual((await read()).position, initial.position)
  assert.equal((await read()).fov, initial.fov)
  await key('Home')
  await key('End')
  await key('ArrowLeft')
  await ready(latest.sha)
  assert.equal(await page.locator('iframe').count(), 1)
  assert.equal(await page.locator('#hash').textContent(), latest.sha.slice(0, 7))
  await key('3')
  assert.equal((await read()).view, 'underneath')
  await key('h')
  assert.equal(await page.locator('body.idle, #hide, #camera header').count(), 0)
  assert.ok(await visible('tips'))
  await page.click('#dock [data-light=afternoon]')
  assert.equal((await read()).light, 'afternoon')
  assert.deepEqual(await pickerTheme(), Array(4).fill('light'))
  await page.click('#dock [data-light=night]')
  assert.equal((await read()).light, 'night')
  assert.deepEqual(await pickerTheme(), Array(4).fill('dark'))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => document.querySelector('iframe:not([inert])').contentWindow.innerWidth === 390)
  await key('c')
  assert.ok(await page.locator('#commits').isVisible())
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  await key('Escape')
  available = [...available, { ...commits[3], unavailable: true }]
  await key('n')
  await page.waitForFunction(() => document.querySelector('#count').textContent === '3 of 5')
  await key('End')
  await page.waitForSelector('#notice.unavailable')
  assert.equal(await page.locator('#stage iframe').count(), 0)
  await key('ArrowLeft')
  await ready(commits[2].sha)
  assert.deepEqual(errors, [])
})

test('desktop comparison preloads only the other endpoint and swaps live scenes in place', async t => {
  const server = await serve({ getHistory: async () => [first, second, latest] })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })
  const requests = []
  page.on('request', req => {
    const path = new URL(req.url()).pathname
    if (path.startsWith('/scene/')) requests.push(path.slice(7))
  })
  // Count pending animation callbacks so a hidden renderer can't keep running.
  await page.addInitScript(() => {
    if (window === top) return
    const request = window.requestAnimationFrame.bind(window)
    const cancel = window.cancelAnimationFrame.bind(window)
    const pending = window.pending = new Set()
    window.requestAnimationFrame = fn => {
      const id = request(now => {
        pending.delete(id)
        fn(now)
      })
      pending.add(id)
      return id
    }
    window.cancelAnimationFrame = id => {
      pending.delete(id)
      cancel(id)
    }
  })
  // The report links straight to After. Delay Before to exercise an early click and reversal.
  let release
  const gate = new Promise(resolve => { release = resolve })
  await page.route('**/scene/' + first.sha + '?*', async route => {
    await gate
    await route.continue()
  })
  await page.goto(server.url + '/#' + latest.sha, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('iframe[inert][data-sha="' + first.sha + '"]', { state: 'attached' })
  assert.equal(await page.locator('iframe:visible').count(), 1)
  assert.ok(await page.locator('#notice').isHidden())
  await page.click('#before')
  await page.waitForSelector('#notice')
  await page.click('#after')
  assert.ok(await page.locator('#notice').isHidden())
  release()
  await page.waitForFunction(() => document.querySelector('iframe[inert]')?.contentWindow.riverViewer)
  await page.keyboard.press('3')
  await page.keyboard.press('n')
  await page.mouse.move(160, 310)
  await page.mouse.down()
  await page.mouse.move(198, 346)
  await page.mouse.up()
  const pose = await page.evaluate(() => document.querySelector('iframe:not([inert])').contentWindow.riverViewer.read())
  assert.equal(pose.light, 'night')
  assert.equal(pose.view, 'underneath')
  assert.notEqual(pose.yaw, 0)
  for (const sha of [first.sha, latest.sha, first.sha, latest.sha]) {
    // A prepared scene should be interactive in the click handler itself.
    const result = await page.evaluate(() => {
      document.querySelector('#compare [aria-pressed=false]').click()
      const shown = document.querySelector('iframe:not([inert])')
      const hidden = document.querySelector('iframe[inert]')
      return {
        sha: shown.dataset.sha, pose: shown.contentWindow.riverViewer.read(),
        waiting: !document.querySelector('#notice').hidden,
        paused: hidden.contentWindow.pending.size === 0,
      }
    })
    assert.equal(result.sha, sha)
    assert.equal(result.waiting, false)
    assert.ok(result.paused)
    assert.deepEqual(result.pose, pose)
  }
  assert.deepEqual(requests, [latest.sha, first.sha])
  await page.click('#settings')
  await page.click('#full-history')
  assert.equal(await page.locator('#stage iframe').count(), 1)

  // A failed background request must leave After usable and allow a fresh click.
  await page.route('**/scene/' + first.sha + '?*', route => route.abort(), { times: 1 })
  const failed = page.waitForEvent('requestfailed', req => req.url().includes(first.sha))
  await page.click('#settings')
  await page.click('#full-history')
  await failed
  await page.waitForFunction(() => document.querySelectorAll('#stage iframe').length === 1)
  assert.ok(await page.locator('#notice').isHidden())
  assert.equal(await page.locator('iframe:not([inert])').getAttribute('data-sha'), latest.sha)
  await page.click('#before')
  await page.waitForSelector('iframe:not([inert])[data-sha="' + first.sha + '"]')
  assert.deepEqual(requests, [latest.sha, first.sha, first.sha, first.sha])
})

test('W follows the camera immediately and presets reset free movement', async t => {
  const server = await serve({ getHistory: async () => [first, latest] })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })
  const read = () => page.evaluate(() => document.querySelector('iframe:not([inert])').contentWindow.riverViewer.read())
  await page.goto(server.url)
  for (const commit of [first, latest]) {
    if (commit === latest) await page.keyboard.press('ArrowRight')
    await page.waitForSelector('iframe:not([inert])[style*="visible"][data-sha="' + commit.sha + '"]')
    await page.keyboard.press('2')
    const home = await read()
    await page.mouse.move(320, 240)
    await page.mouse.down()
    await page.mouse.move(680, 430)
    await page.mouse.up()
    assert.ok(Math.abs((await read()).yaw) > 0.68)
    await page.keyboard.down('w')
    await page.waitForFunction(() => document.querySelector('iframe:not([inert])').contentWindow.riverViewer.read().position[1] > 3)
    await page.mouse.move(680, 430)
    await page.mouse.down()
    await page.mouse.move(680, 50)
    await page.mouse.up()
    await page.waitForFunction(() => document.querySelector('iframe:not([inert])').contentWindow.riverViewer.read().position[1] === 1)
    await page.keyboard.up('w')
    const low = await read()
    await page.keyboard.down('Space')
    await page.waitForFunction(() => document.querySelector('iframe:not([inert])').contentWindow.riverViewer.read().position[1] > 4)
    await page.keyboard.up('Space')
    const high = await read()
    assert.equal(high.position[0], low.position[0])
    assert.equal(high.position[2], low.position[2])
    await page.waitForTimeout(120)
    assert.deepEqual((await read()).position, high.position)
    await page.keyboard.press('2')
    assert.deepEqual((await read()).position, home.position)
  }
})

test('mobile with data saver loads on demand and restores detail after a pan even with reduced motion', async t => {
  const server = await serve({ getHistory: async () => [first, latest] })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 3,
    isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  })
  const requests = [], errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', req => {
    const path = new URL(req.url()).pathname
    if (path.startsWith('/scene/')) requests.push(path.slice(7))
  })
  // Measure the geometry submitted by the live scene. At rest the
  // animation loop continues but reduced motion suppresses unnecessary draws.
  await page.addInitScript(() => {
    if (window === top) return Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
    const gl = WebGL2RenderingContext.prototype
    const draw = gl.drawElementsInstanced
    // The individual leaves beside the bridge use the bud attribute. A
    // swap to textured sprays makes this single crown flash during a pan.
    const use = gl.useProgram
    const leaves = new WeakMap()
    let detailed = false
    gl.useProgram = function (program) {
      use.apply(this, arguments)
      if (program && !leaves.has(program)) leaves.set(program, this.getAttribLocation(program, 'bud') >= 0)
      detailed = leaves.get(program)
    }
    let triangles = 0, drewLeaves = false
    const samples = window.samples = []
    gl.drawElementsInstanced = function (mode, count, type, offset, instances) {
      if (mode === this.TRIANGLES) triangles += instances * count / 3
      if (detailed) drewLeaves = true
      return draw.apply(this, arguments)
    }
    requestAnimationFrame(function sample() {
      if (triangles) samples.push({ triangles, drewLeaves })
      drewLeaves = false
      triangles = 0
      requestAnimationFrame(sample)
    })
  })
  const ready = sha => page.waitForSelector('iframe:not([inert])[data-sha="' + sha + '"]')
  await page.goto(server.url + '/#' + latest.sha)
  await ready(latest.sha)
  const live = page.mainFrame().childFrames()[0]
  await live.waitForFunction(() => samples.length)
  // Repeat the preset once to exclude the first frame's shadow-map build.
  await live.evaluate(() => { samples.length = 0; riverViewer.select(1) })
  await live.waitForFunction(() => samples.length)
  const full = await live.evaluate(() => samples.pop().triangles)
  assert.deepEqual(requests, [latest.sha])
  assert.equal(await page.locator('iframe').count(), 1)
  await page.mouse.move(180, 400)
  await page.mouse.down()
  await page.mouse.move(192, 400, { steps: 6 })
  await page.mouse.up()
  // Rail simplification still saves about 15% even on a fresh reflection.
  await live.waitForFunction(n => samples.some(v => v.triangles < n * 0.9) && samples.at(-1).triangles > n * 0.9, full)
  assert.ok(await live.evaluate(() => samples.every(v => v.drewLeaves)), 'individual leaves stayed visible throughout the drag')
  const pose = await live.evaluate(() => riverViewer.read())
  assert.notEqual(pose.yaw, 0)
  assert.deepEqual(requests, [latest.sha])
  await page.click('#before')
  await ready(first.sha)
  await page.click('#after')
  await ready(latest.sha)
  const restored = await live.evaluate(() => riverViewer.read())
  assert.equal(restored.yaw, pose.yaw)
  assert.deepEqual(restored.position, pose.position)
  assert.ok(Math.abs(restored.fov - pose.fov) < 1e-8)
  assert.deepEqual(requests, [latest.sha, first.sha])
  assert.deepEqual(errors, [])
})

test('mobile downloads After during a drag, then warms it for a synchronous first switch', async t => {
  const server = await serve({ getHistory: async () => [first, latest] })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  let release
  const gate = new Promise(resolve => { release = resolve })
  await page.route('**/scene/' + latest.sha + '?*', async route => {
    await gate
    await route.continue()
  })
  await page.goto(server.url, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('iframe:not([inert])')
  await page.mouse.move(160, 400)
  await page.mouse.down()
  release()
  await page.waitForFunction(() => document.querySelector('iframe[inert]')?.contentDocument?.querySelector('#status'))
  await page.mouse.move(215, 400, { steps: 10 })
  const pose = await page.evaluate(() => document.querySelector('iframe:not([inert])').contentWindow.riverViewer.read())
  assert.notEqual(pose.yaw, 0)
  assert.equal(await page.evaluate(() => !!document.querySelector('iframe[inert]').contentWindow.riverViewer), false)
  await page.mouse.up()
  await page.waitForFunction(() => document.querySelector('iframe[inert]')?.contentDocument?.querySelector('#status')?.hidden)
  const result = await page.evaluate(() => {
    document.querySelector('#after').click()
    const shown = document.querySelector('iframe:not([inert])')
    return [shown.dataset.sha, shown.contentWindow.riverViewer.read().yaw, document.querySelector('#notice').hidden]
  })
  assert.deepEqual(result, [latest.sha, pose.yaw, true])
  assert.deepEqual(errors, [])
})

test('an early mobile switch keeps Before pannable and transfers the final pose', async t => {
  const server = await serve({ getHistory: async () => [first, latest] })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  })
  let release
  const gate = new Promise(resolve => { release = resolve })
  let requests = 0
  await page.route('**/scene/' + latest.sha + '?*', async route => {
    requests++
    await gate
    await route.continue()
  })
  await page.goto(server.url, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('iframe:not([inert])')
  await page.tap('#after')
  await page.waitForSelector('#notice')
  await page.mouse.move(160, 400)
  await page.mouse.down()
  await page.mouse.move(215, 400, { steps: 5 })
  await page.mouse.up()
  const read = () => page.evaluate(() => document.querySelector('iframe:not([inert])').contentWindow.riverViewer.read())
  const pose = await read()
  assert.notEqual(pose.yaw, 0)
  release()
  await page.waitForSelector('iframe:not([inert])[data-sha="' + latest.sha + '"]')
  assert.equal((await read()).yaw, pose.yaw)
  assert.equal(requests, 1)
  assert.ok(await page.locator('#notice').isHidden())
})

test('touch zoom, precise panning and two-finger travel work across Before and After', async t => {
  const server = await serve({ getHistory: async () => [first, latest] })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  })
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', {
    type: 'touch' + type, touchPoints: points.map(([x, y], id) => ({ x, y, id })),
  })
  const ready = sha => page.waitForSelector('iframe:not([inert])[data-sha="' + sha + '"]')
  const read = () => page.evaluate(() => document.querySelector('iframe:not([inert])').contentWindow.riverViewer.read())
  await page.goto(server.url, { waitUntil: 'domcontentloaded' })
  await ready(first.sha)
  await page.waitForSelector('#gestures')
  for (const next of [latest, first]) {
    const start = await read()
    await touch('Start', [240, 420], [250, 420])
    await touch('Move', [110, 420], [380, 420])
    await touch('End')
    const zoomed = await read()
    assert.ok(Math.abs(zoomed.fov - 5) < 1e-6)
    assert.notEqual(zoomed.yaw, start.yaw)
    assert.deepEqual(zoomed.position, start.position)
    await touch('Start', [120, 400])
    await touch('Move', [180, 400])
    await touch('End')
    const pan = await read()
    const pixels = Math.abs(pan.yaw - zoomed.yaw) * 844 / (2 * Math.tan(pan.fov * Math.PI / 360))
    assert.ok(Math.abs(pixels - 60) < 2, '60px drag moved ' + pixels + 'px')
    await touch('Start', [140, 400], [240, 400])
    await touch('Move', [140, 340], [240, 340])
    await touch('End')
    const moved = await read()
    assert.notDeepEqual(moved.position, pan.position)
    assert.equal(moved.fov, pan.fov)
    await page.tap(next === latest ? '#after' : '#before')
    await ready(next.sha)
    const restored = await read()
    assert.deepEqual(restored.position, moved.position)
    assert.ok(Math.abs(restored.fov - moved.fov) < 1e-6)
    assert.ok(Math.abs(restored.rotation[1] - moved.rotation[1]) < 1e-6)
    await page.keyboard.press('2')
  }
})
