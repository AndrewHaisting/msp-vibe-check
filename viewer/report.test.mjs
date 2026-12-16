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
  for (const commit of commits) {
    const first = notes.find(note => note.hash && commit.sha.startsWith(note.hash))
    assert.equal(data.decisions[commit.sha.slice(0, 7)], first?.id)
  }
  for (const note of notes) {
    const revision = note.hash || note.relatedHash
    assert.equal(commits.filter(c => c.sha.startsWith(revision)).length, 1, note.id)
    for (const { file } of note.frames) assert.ok(data.files.has(file))
  }
  assert.doesNotMatch(data.json, /<\/?(?:article|a |script|img)|\/Users\//)
  assert.equal(data.files.size, 221)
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
  assert.equal(await bridge.evaluate(el => getComputedStyle(el).outlineStyle), 'none')
  assert.ok(await tip.isHidden())
  await page.waitForSelector(`article[data-id="${notes.at(-1).id}"]`)
  assert.equal(await bridge.locator('.past').count(), 90)
  assert.ok(Number(await bridge.locator('#progress stop').first().getAttribute('offset')) > .97)
  assert.ok(page.url().endsWith('#' + notes.at(-1).id))
  assert.equal(await page.textContent('.solution h4'), 'What Astra found')
  assert.equal(await page.textContent('.solution > p'), notes.at(-1).answers[3])
  const trial = page.locator('.notes details p')
  assert.ok(await trial.isHidden())
  await page.click('.notes summary')
  await trial.waitFor({ state: 'visible' })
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
    await page.waitForSelector(`article[data-id="${finish === 'touchEnd' ? notes[0].id : notes.at(-1).id}"]`)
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
  assert.equal(await article.locator('.metadata').innerText(), 'Decision 13 of 90\n12:05 AM')
  assert.match(await article.locator('.commit-row a').getAttribute('href'), /history#2222096/)
  assert.equal(await article.locator('.commit-row span').last().textContent(), 'build suspended box girders and bolted cross frames')
  assert.equal(await article.locator('h3 .label').textContent(), 'The problem Astra found')
  assert.equal(await article.locator('.solution h4').textContent(), 'The solution')
  assert.deepEqual(await article.locator('.label').evaluateAll(labels =>
    labels.map(label => getComputedStyle(label).textTransform)), ['uppercase', 'uppercase'])
  const layout = () => article.evaluate(el => {
    const bounds = selector => el.querySelector(selector).getBoundingClientRect()
    const problem = bounds('.decision'), solution = bounds('.solution')
    const before = bounds('.images figure:first-child'), after = bounds('.images figure:last-child')
    return {
      stacked: problem.bottom < solution.top && solution.bottom < before.top && before.bottom < after.top,
      paired: problem.right < solution.left && problem.left === before.left && solution.left === after.left &&
        Math.max(problem.bottom, solution.bottom) < before.top && before.top === after.top,
    }
  })
  assert.ok((await layout()).stacked)
  await page.setViewportSize({ width: 1280, height: 900 })
  assert.ok((await layout()).paired)
  await page.setViewportSize({ width: 390, height: 844 })
  const [before, after] = await page.locator('.images figure').all()
  assert.ok((await before.boundingBox()).y < (await after.boundingBox()).y)
  await page.click('.return')
  await page.waitForURL(url + '#journal')
  assert.equal(await page.getAttribute('#bridge', 'aria-valuenow'), '13')
  await page.waitForFunction(() => Math.abs(document.querySelector('#journal').getBoundingClientRect().top) < 12)
  assert.ok((await page.locator('#bridge').boundingBox()).y < 200)
  await page.click('footer a[href="#"]')
  await page.waitForFunction(() => scrollY === 0)
  assert.equal(page.url(), url)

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
  assert.ok(await related.isHidden())
  await page.click('.related summary')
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
  assert.equal(await page.locator('header a').count(), 1)
  const live = page.locator('header').getByRole('link', { name: 'Try in browser' })
  assert.ok(await live.isVisible())
  assert.equal(await live.getAttribute('href'), '../#' + (await history())[0].sha)
  assert.doesNotMatch(await page.innerText('.intro'), /Minneapolis, MN/i)
  assert.ok(await page.locator('.elevation').isVisible())
  const intro = page.locator('.intro p')
  assert.equal(await intro.textContent(), 'I handed it a rough 3D scene and one ambitious prompt. Then I let it run for 8 hours and use 6 million tokens.')
  assert.ok(await intro.evaluate(p => [p, ...p.querySelectorAll('*')].every(el => getComputedStyle(el).fontStyle === 'normal')))
  assert.equal(await page.textContent('#brief-title a span'), '↗')
  const comparison = page.locator('.compare')
  assert.ok((await intro.boundingBox()).y < (await comparison.boundingBox()).y)
  // Neither image can show through on the other side while its partner loads.
  assert.deepEqual(await comparison.evaluate(node => {
    const { left, top, width } = node.getBoundingClientRect()
    return [.25, .75].map(x => document.elementsFromPoint(left + width * x, top + 50)
      .filter(el => el.matches('.compare img')).map(img => img.id))
  }), [['before'], ['after']])
  assert.deepEqual(await page.locator('.compare .toolbar button').evaluateAll(
    buttons => buttons.map(button => button.getAttribute('aria-label'))), ['Day', 'Night'])
  await page.setViewportSize({ width: 390, height: 844 })
  for (const light of ['night', 'afternoon']) {
    await page.click('.compare [data-light=' + light + ']')
    await page.locator('.compare img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
    assert.equal(await page.getAttribute('#before', 'src'), 'frames/before-river-' + light + '.webp')
    assert.equal(await page.getAttribute('#after', 'src'), 'frames/matched-river-' + light + '.webp')
    assert.deepEqual(await page.locator('.compare img').evaluateAll(imgs => imgs.map(i => i.currentSrc.split('/').pop())),
      ['matched', 'before'].map(v => 'mobile-' + v + '-river-' + light + '.webp'))
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.waitForFunction(() => document.querySelector('#after').currentSrc.endsWith('/matched-river-afternoon.webp'))
  await page.locator('.compare input').press('End')
  assert.equal(await page.locator('.compare input').inputValue(), '100')
  const notes = page.locator('.prompt-notes details')
  assert.equal(await notes.count(), 5)
  const promptLink = page.locator('#brief-title').getByRole('link', { name: 'PROMPT.md' })
  assert.equal(await promptLink.getAttribute('href'), 'OVERNIGHT_PROMPT.md')
  const heading = await page.locator('.brief-heading').boundingBox()
  const firstRow = await notes.first().boundingBox()
  assert.ok(firstRow.x > heading.x + heading.width)
  assert.equal(firstRow.y, heading.y)
  await notes.first().locator('summary').click()
  await notes.nth(1).locator('summary').press('Enter')
  assert.equal(await page.locator('.prompt-notes details[open]').count(), 1)
  await notes.nth(1).locator('.excerpt').waitFor({ state: 'visible' })
  await notes.nth(1).locator('summary').press('Enter')
  assert.equal(await page.locator('.prompt-notes details[open]').count(), 0)
  assert.deepEqual(await notes.first().locator('a').allTextContents(), [
    'What gives away the illusion first? Fix that. Look again.',
    'a list of things', 'GTA VI and Red Dead Redemption 2', 'how to spend the rest of the night',
  ])
  const geography = notes.nth(1)
  assert.equal(await geography.locator('.excerpt').count(), 1)
  assert.match(await geography.textContent(), /three photos just to set the starting camera angles/)
  const session = notes.filter({ hasText: 'I gave it all night.' })
  assert.match(await session.locator('p').textContent(), /a rough 3D scene in three\.js/)
  const verse = session.locator('.specs + .lyric blockquote')
  assert.match((await verse.textContent()).trim(), /^“[\s\S]*”$/)
  assert.equal(await verse.locator('strong').textContent(), 'If it takes all night long')
  assert.equal(await session.locator('.specs small').count(), 0)
  assert.equal(await session.locator('table').count(), 1)
  const stats = await session.locator('tr').evaluateAll(rows =>
    Object.fromEntries(rows.map(row => [...row.cells].map(cell => cell.textContent))))
  assert.deepEqual(stats, {
    Model: 'GPT-6.3 Astra', 'Reasoning effort': 'Persistent',
    Start: 'Dec 14, 11:09:16 PM', End: 'Dec 15, 7:00:53 AM', Duration: '7h 51m 37s',
    'Token budget': '6,000,000', 'Tokens used': '5,999,470', Commits: '104',
    'Source files changed': '71', 'Lines of code added': '+11,070', 'Lines of code removed': '−1,247',
    Decisions: '90', 'Journal images': '213',
  })
  const [start, end] = await session.locator('time').evaluateAll(times => times.map(t => Date.parse(t.dateTime)))
  assert.equal(end - start, 28297000)
  for (const note of await notes.all()) {
    const summary = note.locator('summary')
    await summary.click()
    await note.locator('p').first().waitFor({ state: 'visible' })
    const links = await note.locator('[data-passage]').all()
    assert.ok(links.length)
    for (const link of links) {
      const passage = await link.getAttribute('data-passage') || await link.textContent()
      await link.click()
      const target = page.locator('#prompt[open] .highlight')
      if (await link.getAttribute('data-headings') !== null) {
        assert.deepEqual(await target.allTextContents(), [
          'The Grain Belt sign', 'Vegetation', 'Lighting and atmosphere', 'The Mississippi River',
          'Bridge architecture', 'Geographic accuracy', 'Supporting environmental detail',
        ])
        assert.equal(await page.locator('#prompt h2.highlight').count(), 7)
        assert.equal(await page.locator('#prompt select').count(), 0)
      } else {
        assert.equal(await target.count(), 1)
        if (passage === 'GTA VI') assert.match(await target.textContent(), /Red Dead Redemption 2/)
      }
      assert.ok((await target.first().textContent()).includes(passage))
      assert.ok(await target.first().evaluate(node => {
        const rect = node.getBoundingClientRect()
        const pane = node.parentElement.getBoundingClientRect()
        return rect.top >= pane.top && rect.top < pane.bottom
      }))
      await page.keyboard.press('Escape')
      await page.waitForSelector('#prompt', { state: 'hidden' })
      assert.ok(await link.evaluate(node => node === document.activeElement))
    }
    await summary.press('Enter')
    await note.locator('p').first().waitFor({ state: 'hidden' })
  }
  await promptLink.click()
  assert.equal(await page.locator('#prompt .highlight').count(), 0)
  assert.equal(await page.locator('.markdown').evaluate(node => node.scrollTop), 0)
  const sources = text => geography.locator('p').filter({ hasText: text })
    .locator('a[href^="https"]').evaluateAll(links => links.map(a => a.href))
  const supplied = await sources('I also gave Astra')
  const discovered = await sources('more than two dozen other sources')
  const promptLinks = await page.locator('#prompt .markdown a').evaluateAll(links => links.map(a => a.href))
  assert.deepEqual(supplied, promptLinks)
  assert.equal(discovered.length, 2)
  for (const href of discovered) assert.ok(!promptLinks.includes(href))
  assert.equal(await page.textContent('#prompt h1'), 'Minneapolis, one summer evening')
  assert.equal(await page.locator('#prompt tbody tr').count(), 3)
  assert.equal(await page.locator('#prompt a[href^="references/"]').count(), 0)
  assert.equal(await page.textContent('#prompt-title'), 'OVERNIGHT_PROMPT.md')
  const original = await fetch(url + 'OVERNIGHT_PROMPT.md')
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
  assert.equal(download.suggestedFilename(), 'OVERNIGHT_PROMPT.md')
  assert.equal(await new Response(await download.createReadStream()).text(), markdown)
  await page.evaluate(() => { navigator.clipboard.write = async () => { throw Error('Denied') } })
  await copy.click()
  assert.match(await page.textContent('#copy-status'), /Copy failed/)
  await page.getByRole('button', { name: 'Close prompt' }).click()
  assert.equal(await page.locator('.research [data-prompt]').count(), 0)
  assert.equal(await page.getByText('View in prompt').count(), 0)
  const steps = await page.locator('.prompt-notes ol li').allTextContents()
  assert.equal(steps.length, 8)
  const originalSteps = await page.locator('#prompt ol').first().locator('li').allTextContents()
  assert.deepEqual(steps, originalSteps.map(step => step.trim()))
  await page.click('[aria-controls=sign-study]')
  assert.equal(await page.getAttribute('#sign-study .moment', 'href'), '#sign')
  await page.click('[aria-controls=sign-bulbs]')
  assert.match(await page.textContent('#sign-study .moment'), /4:14 AM.*Decision 50/)
  const bulbTab = page.waitForEvent('popup')
  await page.click('#sign-study .moment')
  const bulbDecision = await bulbTab
  await bulbDecision.waitForSelector('article[data-id="frosted-bulbs"]')
  await bulbDecision.close()
  const problems = new Map(JSON.parse((await report()).json).map(n => ['#' + n.id, n.answers[0]]))
  assert.equal(await page.textContent('.research > p a[href="#journal"] strong'), '90 autonomous decisions')
  const introSources = page.locator('.research > p a[href^="https:"]')
  assert.deepEqual(await introSources.evaluateAll(links => links.map(link => link.href)), [
    'https://www.startribune.com/after-21-years-of-darkness-landmark-grain-belt-sign-relit-above-hennepin-avenue-bridge/467331393',
    'https://www.dnr.state.mn.us/rys/pg/floodplainforest.html',
    'https://registry.opendata.aws/usgs-lidar/',
  ])
  assert.ok(await introSources.evaluateAll(links => links.every(link =>
    link.target === '_blank' && link.relList.contains('noopener'))))
  await page.goto(url + '#branch-competition')
  await page.waitForSelector('article[data-id="branch-competition"]')
  assert.match(await page.getAttribute('.decision p a', 'href'), /dnr\.state\.mn\.us/)
  const indexed = []
  for (const topic of await page.locator('.topics button').all()) {
    await topic.click()
    const study = page.locator('#' + await topic.getAttribute('aria-controls'))
    await study.waitFor({ state: 'visible' })
    await study.locator('img:visible').evaluateAll(images => Promise.all(images.map(img => img.decode())))
    const links = await study.locator('p a[href^="#"]').evaluateAll(links => links.map(a => a.hash))
    assert.ok(await study.locator('a').evaluateAll(links =>
      links.every(a => a.target === '_blank' && a.relList.contains('noopener'))))
    if (await study.getAttribute('id') === 'bridge-study') {
      assert.equal(await study.locator('.bridge-notes a[href^="https:"]').count(), 8)
    }
    const toggle = study.locator('.study-links button')
    const decisions = study.locator('.decisions')
    assert.equal(await toggle.getAttribute('aria-controls'), await decisions.getAttribute('id'))
    assert.ok(await decisions.isHidden())
    await toggle.click()
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
    assert.ok(await decisions.isVisible())
    const list = decisions.locator('a')
    const ids = await list.evaluateAll(links => links.map(a => a.hash))
    const labels = await list.evaluateAll(links => links.map(a => a.lastChild.textContent))
    assert.deepEqual(labels, ids.map(id => problems.get(id)))
    const moment = study.locator('.moment')
    assert.match(await moment.textContent(), /[AP]M.*Decision \d+/)
    assert.ok(ids.includes(await moment.getAttribute('href')))
    await toggle.click()
    assert.ok(await decisions.isHidden())
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
    assert.ok((await toggle.textContent()).startsWith('All ' + ids.length + ' '))
    await toggle.click()
    indexed.push(...ids)
    for (const link of links) assert.ok(ids.includes(link), link)
    const id = ids[0].slice(1)
    const popup = page.waitForEvent('popup')
    await list.first().click()
    const tab = await popup
    await tab.waitForSelector('article[data-id="' + id + '"]')
    await tab.close()
    assert.ok(await study.isVisible())
  }
  // The retired camera topic remains available through the journal search.
  assert.equal(new Set(indexed).size, 71)
  assert.ok(indexed.every(id => problems.has(id)))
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
  assert.equal(await page.locator('#bridge').evaluate(el => getComputedStyle(el).outlineStyle), 'solid')
  await page.waitForSelector('article[data-id="baseline"]')
  await page.keyboard.press('ArrowRight')
  await page.waitForSelector('article[data-id="motion"]')
  assert.equal(await page.locator('article img, article .gallery').count(), 0)
  assert.equal(await page.textContent('.commit-row span'), 'Related commit 39c072b')
  assert.match(await page.getAttribute('.commit-row a', 'href'), /history#39c072b/)
  assert.ok(await page.locator('.solution p').isVisible())
  await page.click('#find')
  await page.fill('#search', 'b56e0a6')
  assert.equal(await page.locator('#results button').count(), 1)
  await page.keyboard.press('Enter')
  await page.waitForSelector('article[data-id="sign"]')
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
  assert.ok(await page.locator('.elevation').isHidden())
  const mobileComparison = await comparison.boundingBox()
  const mobileIntro = await intro.boundingBox()
  assert.ok(mobileIntro.y + mobileIntro.height <= mobileComparison.y)
  assert.deepEqual(await intro.locator('strong').allTextContents(), ['8 hours', '6 million'])
  const mobileHeading = await page.locator('.brief-heading').boundingBox()
  assert.ok((await notes.first().boundingBox()).y >= mobileHeading.y + mobileHeading.height)
  await promptLink.press('Enter')
  assert.equal(await page.textContent('#prompt[open] #prompt-title'), 'OVERNIGHT_PROMPT.md')
  await page.keyboard.press('Escape')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const popup = page.waitForEvent('popup')
  await page.click('article .commit-row a')
  const viewer = await popup
  await viewer.click('#chooser')
  assert.match(viewer.url(), /\?history#b56e0a6/)
  const back = viewer.waitForEvent('popup')
  await viewer.click('.entry[aria-current=true] .decision')
  const linked = await back
  await linked.waitForSelector('article h3')
  const sign = JSON.parse((await report()).json).find(n => n.id === 'sign')
  assert.equal(await linked.textContent('article h3'), 'The problem Astra found ' + sign.answers[0])
  assert.equal(await linked.textContent('article h3 + p'), sign.answers[1])
  assert.equal(await linked.textContent('.solution h4'), 'The solution')
  assert.equal(await linked.textContent('.solution > p'), sign.answers.slice(2).join(' '))
  assert.equal(await linked.locator('.notes details').count(), 0)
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
  await page.waitForSelector('#bridge-study .study-links button')
  assert.deepEqual(await page.locator('.topics button').evaluateAll(buttons =>
    buttons.map(b => b.getAttribute('aria-controls'))),
  ['bridge-study', 'sign-study', 'sun-study', 'trees-study', 'river-study', 'skyline-study'])
  assert.equal(await page.locator('#research a[href*="history"], #research .revision').count(), 0)
  assert.ok(await page.getByRole('heading', { name: 'Look closer', exact: true }).isVisible())
  assert.equal(await page.locator('footer a[href="https://www.openstreetmap.org/copyright"]').count(), 1)
  assert.ok(await page.evaluate(async () => {
    await document.fonts.ready
    return ['Public', 'Archivo'].every(family => [...document.fonts].some(font => font.family === family && font.status === 'loaded')) &&
      getComputedStyle(document.querySelector('.intro'), '::before').backgroundImage.includes('gradient')
  }))
  assert.equal(requests, 0)
  await page.locator('#research').scrollIntoViewIfNeeded()
  await page.waitForSelector('#bridge-study canvas')
  assert.equal(await page.locator('.stage .load, .stage details, .stage p').count(), 0)
  for (const name of ['bridge', 'sign']) {
    const study = page.locator('#' + name + '-study')
    if (name === 'sign') await page.click('[aria-controls=sign-study]')
    const canvas = study.locator('canvas')
    await canvas.waitFor()
    assert.equal(await page.locator('canvas').count(), 1)
    assert.ok(!await canvas.evaluate(el => el === document.activeElement))
    assert.ok(await study.locator('.poster').isHidden())
    await canvas.press('ArrowRight')
    if (name === 'sign') {
      await study.locator('[data-tool=focus]').click()
      await study.locator('[aria-controls=sign-cap]').click()
      assert.equal(await page.locator('canvas').count(), 0)
      await study.getByRole('button', { name: 'Lights', exact: true }).click()
      assert.deepEqual(await study.locator('.study-frame span').allTextContents(), ['Unlit', 'Lit'])
      await study.locator('[data-model-view]').click()
      await canvas.waitFor()
      assert.equal(await page.locator('canvas').count(), 1)
    } else {
      const views = study.locator('.bridge-views')
      assert.equal(await views.locator('[aria-pressed=true]').getAttribute('data-view'), 'home')
      for (const [view, id] of [['decks', 'frames'], ['rail', 'handrail'], ['clamp', 'suspension']]) {
        await views.locator('[data-view=' + view + ']').click()
        assert.equal(await study.locator('[data-decision]:visible').getAttribute('data-decision'), id)
        assert.equal(await study.locator('.moment').getAttribute('href'), '#' + id)
        assert.ok((await study.locator('.poster').getAttribute('src')).endsWith('bridge-' + view + '.webp'))
      }
      const popup = page.waitForEvent('popup')
      await study.locator('.moment').click()
      const tab = await popup
      await tab.waitForSelector('article[data-id=suspension]')
      await tab.close()
      assert.ok(await study.locator('[data-view=clamp][aria-pressed=true]').isVisible())
      await views.locator('[data-view=decks]').click()
    }
    const tools = study.locator('.viewport .tools')
    await tools.getByRole('button', { name: 'Night' }).click()
    assert.ok(await study.locator('.viewport.lit').isVisible())
    assert.equal(await tools.locator('[data-light=night]').getAttribute('aria-pressed'), 'true')
    assert.equal(await page.getAttribute('.compare [data-light=afternoon]', 'aria-pressed'), 'true')
    await page.setViewportSize({ width: 320, height: 640 })
    await tools.getByRole('button', { name: 'Zoom in' }).click()
    await tools.getByRole('button', { name: 'Zoom out' }).click()
    await tools.getByRole('button', { name: 'Reset view' }).click()
    if (name === 'sign') assert.equal(await tools.locator('[data-tool=focus]').getAttribute('aria-pressed'), 'false')
    else assert.ok(await study.locator('[data-view=home][aria-pressed=true]').isVisible())
    await tools.getByRole('button', { name: 'Day' }).click()
    assert.ok(await study.locator('.viewport.lit').isHidden())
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
  await page.click('[aria-controls=sign-study]')
  await page.locator('#sign-study .poster').evaluate(img => img.decode())
  assert.ok(await page.locator('#sign-study .poster').isVisible())
  assert.ok(await page.locator('#sign-study .tools').isHidden())
  assert.ok(await page.locator('#sign-model a[href="#socket-rows"]').isVisible())
  await page.click('[aria-controls="bridge-study"]')
  for (const view of ['home', 'decks', 'clamp', 'rail']) {
    await page.click('#bridge-study [data-view=' + view + ']')
    const poster = page.locator('#bridge-study .poster')
    await poster.evaluate(img => img.decode())
    assert.ok(await poster.isVisible())
    assert.ok(await page.locator('#bridge-study .tools').isHidden())
  }
})

test('phone studies fetch the selected frames and preserve comparisons across views', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 320, height: 700 }, hasTouch: true, reducedMotion: 'reduce' })
  const requests = new Set()
  page.on('request', req => requests.add(req.url().split('/').at(-1)))
  await page.goto(server.url + '/report/')
  await page.waitForSelector('article[data-id]')
  assert.ok(!requests.has('journal-dark-path.webp'))
  await page.tap('[aria-controls=sun-study]')
  const light = page.locator('#sun-study')
  const slider = light.locator('input')
  const touch = await page.context().newCDPSession(page)
  await slider.scrollIntoViewIfNeeded()
  const box = await slider.boundingBox()
  for (const [type, fraction] of [['touchStart', .31], ['touchMove', .55], ['touchMove', .8], ['touchEnd', 0]]) {
    const point = { x: box.x + fraction * box.width, y: box.y + box.height / 2 }
    await touch.send('Input.dispatchTouchEvent', { type, touchPoints: fraction ? [point] : [] })
  }
  await page.waitForFunction(() => document.querySelector('#sun-study input').valueAsNumber >= 78)
  await slider.press('Home')
  await slider.press('ArrowRight')
  assert.equal(await slider.inputValue(), '1')
  assert.ok(requests.has('journal-dark-path.webp'))
  assert.ok(!requests.has('journal-lit-tower.webp'))
  assert.ok(!requests.has('night-reference.webp'))
  await light.getByRole('button', { name: 'Photo', exact: true }).tap()
  assert.ok(await slider.isHidden())
  assert.ok(await light.locator('.photo-credit').isVisible())
  await light.getByRole('button', { name: 'Compare', exact: true }).tap()
  await light.locator('.enlarge').tap()
  const enlarged = page.locator('#study-zoom input')
  assert.equal(await enlarged.inputValue(), '1')
  await enlarged.press('End')
  await page.keyboard.press('Escape')
  await slider.waitFor()
  assert.equal(await slider.inputValue(), '100')

  assert.ok(!requests.has('journal-short-globes.webp'))
  for (const subject of ['sign', 'sun', 'trees', 'river', 'skyline']) {
    await page.tap('[aria-controls=' + subject + '-study]')
    const study = page.locator('#' + subject + '-study')
    for (const view of await study.locator('.study-views button').all()) {
      await view.tap()
      const note = await study.locator('[data-decision]:not([hidden])').getAttribute('data-decision')
      assert.equal(await study.locator('.moment').getAttribute('href'), '#' + note)
      if (await view.getAttribute('data-model-view') !== null) {
        assert.ok(await study.locator('.viewport').isVisible())
        assert.ok(await study.locator('.study-frame').isHidden())
        continue
      }
      for (const mode of await study.locator('button[data-frame]:visible').all()) {
        await mode.tap()
        const decision = await mode.getAttribute('data-note') || note
        assert.equal(await study.locator('.moment').getAttribute('href'), '#' + decision)
        const paired = !!await mode.getAttribute('data-before')
        assert.equal(await study.locator('input').isVisible(), paired)
        const images = study.locator('.study-frame img[src]')
        assert.equal(await images.count(), paired ? 2 : 1)
        await images.evaluateAll(nodes => Promise.all(nodes.map(img => img.decode())))
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
    }
  }
})

test('compact drawings and reduced motion survive rapid topic changes on a phone', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' })
  await page.goto(server.url + '/report/')
  await page.waitForSelector('article[data-id]')
  assert.ok(await page.locator('.elevation').isHidden())
  assert.equal(await page.locator('.drawing use[href="#tower"]').count(), 2)
  await page.locator('.eye').hover()
  assert.equal(await page.locator('.eye').evaluate(node => node.getAnimations({ subtree: true }).length), 0)
  assert.equal(await page.locator('main h2 .plate:visible').count(), 3)
  assert.equal(await page.locator('summary .plate:visible').count(), 5)
  assert.equal(await page.locator('.topics .plate:visible').count(), 6)
  await page.locator('.topics button').evaluateAll(buttons => {
    for (const i of [2, 4, 3, 5, 4]) buttons[i].click()
  })
  assert.equal(await page.getAttribute('.topics [aria-pressed=true]', 'aria-controls'), 'river-study')
  assert.ok(await page.locator('#river-study').isVisible())
  assert.equal(await page.evaluate(() => document.querySelector('#river-study').getAnimations({ subtree: true }).length), 0)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
})

test('the screenshot switch keeps its labels stationary and the latest choice wins', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'no-preference' })
  await page.goto(server.url + '/report/#cap-alignment')
  const pairs = page.locator('.pairs')
  await pairs.waitFor()
  await page.evaluate(() => document.fonts.ready)
  await pairs.scrollIntoViewIfNeeded()
  const chosen = pairs.locator('[aria-pressed=true]')
  assert.equal(await chosen.textContent(), 'Shape')
  const frames = page.locator('.images button > img:first-child')
  await frames.evaluateAll(images => Promise.all(images.map(img => img.decode())))
  const before = await frames.evaluateAll(images => images.map(img => img.src))
  const labels = await pairs.evaluate(group => {
    const positions = () => [...group.children].map(button => {
      const box = button.getBoundingClientRect()
      return [box.x, box.y, box.width, box.height]
    })
    const initial = positions()
    group.lastElementChild.click()
    for (const effect of group.getAnimations({ subtree: true })) {
      effect.pause()
      effect.currentTime = 75
    }
    const during = positions()
    for (const effect of group.getAnimations({ subtree: true })) effect.finish()
    return { initial, during }
  })
  assert.deepEqual(labels.during, labels.initial)
  await pairs.locator('button').evaluateAll(buttons => {
    for (const index of [0, 1, 0, 1]) buttons[index].click()
  })
  await frames.evaluateAll(images => Promise.all(images.map(img => img.decode())))
  await page.locator('img.outgoing').first().waitFor({ state: 'detached' })
  assert.equal(await chosen.textContent(), 'Detail')
  assert.equal(await page.locator('.images img').count(), 2)
  assert.notDeepEqual(await frames.evaluateAll(images => images.map(img => img.src)), before)
  const switchStyle = group => group.evaluate(el => {
    const { borderRadius, backgroundColor } = getComputedStyle(el)
    return [borderRadius, backgroundColor, getComputedStyle(el, '::before').backgroundColor]
  })
  assert.deepEqual(await switchStyle(pairs), await switchStyle(page.locator('.compare .toolbar')))
})

test('topic and decision content enter in order without moving the navigation', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' })
  await page.goto(server.url + '/report/')
  await page.waitForSelector('article[data-id]')
  // Pause at creation so even a slow test runner can inspect the first frame.
  await page.evaluate(() => {
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const effect = animate.call(this, frames, options)
      if (effect.id === 'panel-enter') effect.pause()
      return effect
    }
  })
  for (const [nav, panel] of [['.topics', '#sun-study'], ['#bridge', 'article[data-id="baseline"]']]) {
    await page.locator(nav).evaluate(el => el.scrollIntoView())
    if (nav === '.topics') await page.click('[aria-controls=sun-study]')
    else await page.locator(nav).press('Home')
    await page.waitForSelector(panel)
    if (nav === '.topics') {
      const caption = page.locator('#sun-study figcaption')
      assert.match(await caption.textContent(), /Drag across the left railing/)
      const frames = await caption.evaluate(el =>
        el.getAnimations().find(animation => animation.id === 'panel-enter').effect.getKeyframes())
      assert.deepEqual(frames.map(frame => Number(frame.opacity)), [0, 1])
      assert.ok(frames.every(frame => !frame.transform && !frame.filter))
    }
    const delays = await page.locator(panel).evaluate(el => el.getAnimations({ subtree: true })
      .filter(animation => animation.id === 'panel-enter')
      .map(animation => {
        const delay = animation.effect.getTiming().delay
        animation.finish()
        return delay
      }))
    assert.ok(delays.length >= 2)
    assert.equal(Math.min(...delays), 0)
    assert.ok(Math.max(...delays) > 0)
    assert.ok(await page.locator(nav).evaluate(el => el.getAnimations({ subtree: true })
      .every(animation => animation.id !== 'panel-enter')))
  }
})

test('late images never restore an earlier topic or decision', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'no-preference' })
  await page.goto(server.url + '/report/')
  await page.waitForSelector('article[data-id="frames"]')
  // Hold the River image and the next decision's images until newer picks are displayed.
  await page.evaluate(() => {
    const decode = HTMLImageElement.prototype.decode
    const delayed = new Promise(resolve => { window.releaseImages = resolve })
    HTMLImageElement.prototype.decode = function () {
      if (this.closest('#river-study') || !this.isConnected) return delayed
      return decode.call(this)
    }
    document.querySelector('[aria-controls="river-study"]').click()
  })
  assert.ok(await page.locator('#bridge-study').isVisible())
  await page.click('[aria-controls="trees-study"]')
  await page.waitForSelector('#trees-study:visible')
  await page.locator('#bridge').scrollIntoViewIfNeeded()
  const bridge = page.locator('#bridge')
  await bridge.press('End')
  await bridge.press('Home')
  await bridge.press('ArrowRight')
  await page.waitForSelector('article[data-id="motion"]')
  await page.evaluate(async () => {
    window.releaseImages()
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  })
  assert.equal(await page.getAttribute('#bridge', 'aria-valuenow'), '2')
  assert.equal(await page.getAttribute('article', 'data-id'), 'motion')
  assert.ok(await page.locator('#trees-study').isVisible())
  assert.equal(await page.locator('.research [id$="-study"]:visible').count(), 1)
})

test('phone readers can change views and topics while the bridge loads', async t => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 3,
    hasTouch: true, isMobile: true, reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  let release
  const delay = new Promise(resolve => { release = resolve })
  await page.route('**/rusty_metal_02_diff.webp', async route => {
    await delay
    await route.continue()
  })
  await page.goto(server.url + '/report/')
  const pending = page.waitForRequest('**/rusty_metal_02_diff.webp')
  await page.locator('.topics').scrollIntoViewIfNeeded()
  await pending
  await page.tap('[data-view=rail]')
  const poster = page.locator('#bridge-study .poster')
  await poster.evaluate(img => img.decode())
  assert.ok(await poster.isVisible())
  assert.ok(await page.locator('#bridge-rail').isVisible())
  await page.tap('[aria-controls=sign-study]')
  await page.waitForSelector('#sign-study canvas')
  release()
  await page.tap('[aria-controls=bridge-study]')
  await page.waitForSelector('#bridge-study canvas')
  assert.equal(await page.locator('canvas').count(), 1)
  assert.ok(await page.locator('#bridge-span').isVisible())
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
})
