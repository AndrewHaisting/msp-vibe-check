import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { serve } from './server.mjs'
import { history } from './history.mjs'
import { report } from './report.mjs'

test('public notes and stills cover the journal and reference real viewer commits', async () => {
  const data = await report()
  const notes = JSON.parse(data.json)
  assert.equal(new Set(notes.map(n => n.id)).size, 90)
  assert.equal(new Set(notes.map(n => n.chapter)).size, 17)
  const commits = await history()
  for (const note of notes) {
    if (note.hash) assert.equal(commits.filter(c => c.sha.startsWith(note.hash)).length, 1)
    for (const { file } of note.frames) assert.ok(data.files.has(file))
  }
  assert.doesNotMatch(data.json, /<\/?(?:article|a |script|img)|\/Users\//)
  assert.equal(data.files.size, 217)
})

test('bridge previews leave the decision and URL intact until selection', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ hasTouch: true })
  const url = server.url + '/report/#frames'
  await page.goto(url)
  await page.waitForSelector('article[data-id="frames"]')
  const notes = JSON.parse((await report()).json)
  const bridge = page.locator('#bridge')
  const tip = page.locator('#bridge-tip')
  await bridge.scrollIntoViewIfNeeded()
  const box = await bridge.boundingBox()
  const y = box.y + box.height / 2
  const end = box.x + box.width - 1
  await page.mouse.move(box.x + 1, y)
  assert.equal(await tip.locator('b').textContent(), notes[0].answers[0])
  await page.mouse.move(end, y)
  assert.ok(await tip.isVisible())
  assert.equal(await tip.locator('b').textContent(), notes.at(-1).answers[0])
  assert.match(await tip.textContent(), /Decision 90 of 90/)
  const bounds = await tip.boundingBox()
  assert.ok(bounds.x + bounds.width <= box.x + box.width + 1)
  assert.equal(page.url(), url)
  assert.equal(await page.getAttribute('article', 'data-id'), 'frames')
  await page.mouse.move(end, box.y - 2)
  assert.ok(await tip.isHidden())
  await page.mouse.click(end, y)
  assert.ok(await tip.isHidden())
  assert.equal(await page.getAttribute('article', 'data-id'), notes.at(-1).id)
  assert.equal(await bridge.locator('.past').count(), 90)
  assert.ok(Number(await bridge.locator('#progress stop').first().getAttribute('offset')) > .97)
  assert.ok(page.url().endsWith('#' + notes.at(-1).id))
  assert.equal(await page.textContent('.solution h4'), 'What did you find?')
  assert.equal(await page.textContent('.solution > p'), notes.at(-1).answers[3])
  const trial = page.locator('.solution details p')
  assert.ok(await trial.isHidden())
  await page.click('.solution summary')
  assert.ok(await trial.isVisible())
  assert.equal(await trial.textContent(), notes.at(-1).answers[2])

  await page.setViewportSize({ width: 390, height: 844 })
  await bridge.scrollIntoViewIfNeeded()
  const mobile = await bridge.boundingBox()
  await page.waitForFunction(() => document.querySelectorAll('#bridge .axis text').length === 5)
  assert.deepEqual(await bridge.locator('.axis text').allTextContents(), ['11 PM', '1 AM', '3 AM', '5 AM', '7 AM'])
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: x ? [{ x, y: mobile.y + mobile.height / 2 }] : []
  })
  for (const finish of ['touchCancel', 'touchEnd']) {
    await touch('touchStart', mobile.x + mobile.width / 2)
    await touch('touchMove', mobile.x + 1)
    await page.waitForFunction(text => document.querySelector('#bridge-tip b').textContent === text, notes[0].answers[0])
    assert.ok(await tip.isVisible())
    assert.equal(await page.getAttribute('article', 'data-id'), notes.at(-1).id)
  assert.equal(await bridge.locator('.past').count(), 90)
  assert.ok(Number(await bridge.locator('#progress stop').first().getAttribute('offset')) > .97)
    await touch(finish)
    assert.ok(await tip.isHidden())
    assert.equal(await bridge.locator('.past').count(), finish === 'touchEnd' ? 1 : 90)
    assert.equal(await page.getAttribute('article', 'data-id'), finish === 'touchEnd' ? notes[0].id : notes.at(-1).id)
  }
})

test('decision links open a case study and return to its selected cable', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const url = server.url + '/report/'
  await page.goto(url + '#frames')
  const article = page.locator('article')
  await page.waitForSelector('article[data-id="frames"]')
  assert.ok(Math.abs((await article.boundingBox()).y) < 2)
  assert.equal(await article.locator('.metadata b').textContent(), 'Decision 13 of 90')
  assert.equal(await article.locator('time').textContent(), '12:05 AM')
  assert.match(await article.locator('.metadata a').getAttribute('href'), /history#2222096/)
  assert.deepEqual(await article.locator(':scope > div').evaluateAll(items => items.map(el => el.className)),
    ['metadata', 'decision', 'gallery', 'solution'])
  const [before, after] = await page.locator('.images figure').all()
  assert.ok((await before.boundingBox()).y < (await after.boundingBox()).y)
  await page.click('.return')
  await page.waitForURL(url + '#journal')
  assert.equal(await page.getAttribute('#bridge', 'aria-valuenow'), '13')
  assert.ok((await page.locator('#bridge').boundingBox()).y < 200)

  await page.goto(url + '#portrait')
  await page.waitForSelector('article[data-id="portrait"]')
  // Measure both figures in the same frame during the gallery entrance animation.
  const tops = await page.locator('.images figure').evaluateAll(
    figures => figures.map(figure => figure.getBoundingClientRect().top))
  assert.equal(tops.length, 2)
  assert.equal(tops[0], tops[1])
  await page.locator('.pairs button').last().click()
  assert.ok((await before.boundingBox()).y < (await after.boundingBox()).y)
  await page.goto(url + '#branch-competition')
  await page.waitForSelector('article[data-id="branch-competition"]')
  const related = page.locator('.related a').first()
  const target = await related.getAttribute('href')
  await related.click()
  await page.waitForSelector('article[data-id="' + target.slice(1) + '"]')
  assert.ok(Math.abs((await article.boundingBox()).y) < 2)
})

test('report prompt, research, filtering, comparison, gallery and viewer round trip', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const url = server.url + '/report/'
  assert.equal((await fetch(url + 'frames/index.html')).status, 404)
  await page.goto(url)
  await page.waitForSelector('article h3')
  assert.deepEqual(await page.locator('.toolbar button').evaluateAll(
    buttons => buttons.map(button => button.getAttribute('aria-label'))), ['Day', 'Night'])
  for (const light of ['night', 'afternoon']) {
    await page.click('[data-light=' + light + ']')
    await page.locator('.compare img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
    assert.equal(await page.getAttribute('#before', 'src'), 'frames/before-river-' + light + '.webp')
    assert.equal(await page.getAttribute('#after', 'src'), 'frames/matched-river-' + light + '.webp')
  }
  await page.locator('.compare input').press('End')
  assert.equal(await page.locator('.compare input').inputValue(), '100')
  await page.click('.brief [data-prompt]')
  assert.equal(await page.textContent('#prompt h1'), 'Minneapolis, one summer evening')
  assert.equal(await page.locator('#prompt tbody tr').count(), 3)
  assert.equal(await page.locator('#prompt a[href^="references/"]').count(), 0)
  assert.equal(await page.textContent('#prompt-title'), 'OVERNIGHT.md')
  const original = await fetch(url + 'OVERNIGHT-v2.md')
  assert.equal(original.status, 200)
  const markdown = await original.text()
  // Keep the test off the system clipboard.
  await page.evaluate(() => {
    navigator.clipboard.write = async ([item]) => {
      window.copied = await (await item.getType('text/plain')).text()
    }
  })
  const copy = page.getByRole('button', { name: 'Copy prompt' })
  await copy.click()
  await page.waitForSelector('#copy-status:not(:empty)')
  assert.equal(await page.evaluate(() => window.copied), markdown)
  const pending = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download prompt' }).click()
  const download = await pending
  assert.equal(download.suggestedFilename(), 'OVERNIGHT.md')
  assert.equal(await new Response(await download.createReadStream()).text(), markdown)
  await page.evaluate(() => { navigator.clipboard.write = async () => { throw Error('Denied') } })
  await copy.click()
  assert.match(await page.textContent('#copy-status'), /Copy failed/)
  await page.getByRole('button', { name: 'Close prompt' }).click()
  assert.equal(await page.locator('.research [data-prompt]').count(), 0)
  assert.equal(await page.getByText('View in prompt').count(), 0)
  assert.match(await page.textContent('#sign-study .question'), /Where are the other 56/)
  const decisions = JSON.parse((await report()).json).map(n => '#' + n.id)
  const indexed = []
  for (const topic of await page.locator('.topics button').all()) {
    await topic.click()
    const study = page.locator('.research [id$="-study"]:visible')
    await study.locator('img:visible').evaluateAll(images => Promise.all(images.map(img => img.decode())))
    const links = await study.locator('p a[href^="#"]').evaluateAll(links => links.map(a => a.hash))
    assert.ok(links.length >= 3)
    await study.locator('.decisions summary').click()
    const list = study.locator('.decisions a')
    const ids = await list.evaluateAll(links => links.map(a => a.hash))
    indexed.push(...ids)
    for (const link of links) assert.ok(ids.includes(link), link)
    const id = ids[0].slice(1)
    await list.first().click()
    await page.waitForFunction(id => document.querySelector('article').dataset.id === id, id)
  }
  assert.deepEqual(indexed.sort(), decisions.sort())
  assert.equal(await page.locator('#hours, .timeline button').count(), 0)
  assert.deepEqual(await page.locator('#bridge .axis text').allTextContents(),
    ['11 PM', '12 AM', '1 AM', '2 AM', '3 AM', '4 AM', '5 AM', '6 AM', '7 AM'])
  assert.equal(await page.locator('.hanger').count(), 90)
  assert.equal(await page.locator('#play, #commits, #strip, #prev, #next, #choose').count(), 0)
  await page.click('#find')
  await page.selectOption('#hour', '7')
  assert.equal(await page.locator('#results button').count(), 20)
  await page.keyboard.press('Escape')
  await page.locator('#bridge').press('Home')
  assert.equal(await page.getAttribute('article', 'data-id'), 'baseline')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.getAttribute('article', 'data-id'), 'motion')
  assert.equal(await page.locator('article img, article a').count(), 0)
  await page.click('#find')
  await page.fill('#search', 'b56e0a6')
  assert.equal(await page.locator('#results button').count(), 1)
  await page.keyboard.press('Enter')
  assert.deepEqual(await page.locator('.images b').allTextContents(), ['Before', 'After'])
  await page.locator('.pairs button').last().click()
  await page.locator('.images button').last().click()
  assert.match(await page.textContent('#zoom p'), /Rebuilt/)
  await page.keyboard.press('ArrowLeft')
  assert.match(await page.textContent('#image-title'), /Before/)
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await page.waitForSelector('article h3')
  assert.equal(await page.getAttribute('article', 'data-id'), 'sign')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const popup = page.waitForEvent('popup')
  await page.click('article .metadata a')
  const viewer = await popup
  await viewer.waitForSelector('#why')
  assert.match(viewer.url(), /\?history#b56e0a6/)
  const back = viewer.waitForEvent('popup')
  await viewer.click('#why')
  const linked = await back
  await linked.waitForSelector('article h3')
  const sign = JSON.parse((await report()).json).find(n => n.id === 'sign')
  assert.equal(await linked.textContent('article h3'), sign.answers[0])
  assert.equal(await linked.textContent('article h3 + p'), sign.answers[1])
  assert.equal(await linked.textContent('.solution h4'), 'What was the fix?')
  assert.equal(await linked.textContent('.solution > p'), sign.answers.slice(2).join(' '))
  assert.equal(await linked.locator('.solution details').count(), 0)
  const last = (await history()).find(c => c.sha.startsWith('5bc9c07'))
  await linked.goto(url + '#why-' + last.sha)
  await linked.waitForSelector('#status:visible')
  assert.match(await linked.textContent('#status'), /No decision was recorded/)
  assert.deepEqual(errors, [])
})

test('Look closer automatically shows one interactive model with a still fallback', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  let requests = 0
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => { if (r.url().endsWith('/inspect.js')) requests++ })
  await page.goto(server.url + '/report/')
  await page.waitForSelector('#sign-study .revision')
  assert.equal(await page.textContent('#research-title'), 'Look closer')
  assert.equal(await page.locator('footer a[href="https://www.openstreetmap.org/copyright"]').count(), 1)
  assert.ok(await page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts].some(font => font.family === 'Plex' && font.status === 'loaded') &&
      getComputedStyle(document.querySelector('.intro'), '::before').backgroundImage.includes('gradient')
  }))
  assert.equal(requests, 0)
  await page.locator('#research').scrollIntoViewIfNeeded()
  await page.waitForSelector('#sign-study canvas')
  assert.equal(await page.locator('.stage .load, .stage details, .stage p').count(), 0)
  for (const [name, hash] of [['sign', 'ba15117'], ['bridge', '2222096']]) {
    const study = page.locator('#' + name + '-study')
    if (name === 'bridge') await page.click('[aria-controls="bridge-study"]')
    assert.match(await study.locator('.revision').getAttribute('href'), new RegExp('history#' + hash))
    const canvas = study.locator('canvas')
    await canvas.waitFor()
    assert.equal(await page.locator('canvas').count(), 1)
    assert.ok(!await canvas.evaluate(el => el === document.activeElement))
    assert.ok(await study.locator('.poster').isHidden())
    await canvas.press('ArrowRight')
    await study.locator('[data-tool=focus]').click()
    if (name === 'sign') {
      await study.locator('[data-tool=light]').click()
      assert.ok(await study.locator('.viewport.lit').isVisible())
      await page.setViewportSize({ width: 390, height: 844 })
    }
    await study.locator('[data-tool=in]').click()
    await study.locator('[data-tool=reset]').click()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.click('[aria-controls="trees-study"]')
  assert.equal(await page.locator('canvas').count(), 0)
  await page.click('[aria-controls="sign-study"]')
  await page.waitForSelector('#sign-study canvas')
  assert.equal(requests, 1)
  assert.deepEqual(errors, [])

  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = type => {
      if (type === 'webgl2') window.triedWebGL = true
      return null
    }
  })
  await page.reload()
  await page.locator('#research').scrollIntoViewIfNeeded()
  await page.waitForFunction(() => window.triedWebGL)
  await page.locator('#sign-study .poster').evaluate(img => img.decode())
  assert.ok(await page.locator('#sign-study .poster').isVisible())
  assert.ok(await page.locator('#sign-study .tools').isHidden())
  assert.ok(await page.locator('#sign-study .description a[href="#socket-rows"]').isVisible())
})
