import { chromium } from 'playwright-core'
import { settle } from './pose.mjs'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const [folder = 'concepts/river/checks/results/viewer', run = 'all'] = process.argv.slice(2)
const site = pathToFileURL(resolve('concepts/river/comparison/index.html'))
const errors = []
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
const links = new Map()
const images = new Set()
const checked = new Set()
await mkdir(folder, { recursive: true })
function observe(page) {
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 150)))
}
try {
  for (const [width, height] of [
    [1480, 950],
    [390, 844],
    [320, 568],
    [844, 390],
    [1024, 768],
  ]) {
    const touch = width < 1024
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
      hasTouch: touch,
      isMobile: touch,
    })
    observe(page)
    const act = async (node) => (touch ? node.tap({ timeout: 4000 }) : node.click({ timeout: 4000 }))
    const use = (s) => act(page.locator(s))
    async function drag(box, start, end) {
      const at = ([x, y]) => ({ x: box.x + box.width * x, y: box.y + box.height * y })
      const from = at(start)
      const to = at(end)
      if (touch) {
        const cdp = await page.context().newCDPSession(page)
        for (const [type, point] of [
          ['touchStart', from],
          ['touchMove', to],
          ['touchEnd', null],
        ])
          await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] })
        await cdp.detach()
      } else {
        await page.mouse.move(from.x, from.y)
        await page.mouse.down()
        await page.mouse.move(to.x, to.y, { steps: 5 })
        await page.mouse.up()
      }
    }
    async function offset() {
      const result = await page.evaluate(() => {
        const [a, b] = ['#left', '#right'].map((s) => getComputedStyle(document.querySelector(s)))
        const picture = document.getElementById('picture')
        if (a.objectFit !== 'none' || b.objectFit !== 'none' || a.objectPosition !== b.objectPosition)
          throw Error('Full size images misaligned')
        const [x, y] = a.objectPosition.split(' ').map((c) => Math.abs(parseFloat(c)))
        if (
          !Number.isInteger(x) ||
          !Number.isInteger(y) ||
          x + picture.clientWidth > 1920 ||
          y + picture.clientHeight > 1080
        )
          throw Error('Crop outside the image')
        if (document.querySelector('dialog').scrollWidth > innerWidth) throw Error('Viewer overflow')
        return [x, y]
      })
      return result
    }
    for (const mode of ['matched', 'reframed']) {
      const fresh = mode === 'reframed'
      if (!fresh) await page.goto(site.href)
      else {
        await use('#reframed')
        await page.waitForURL(/set=reframed/)
      }
      const n = fresh ? 3 : 6
      const tag = width + '-' + mode
      const shot = async (suffix) => {
        await page.waitForTimeout(100)
        await page.screenshot({ path: resolve(folder, tag + '-' + suffix + '.png'), scale: 'css' })
      }
      await page.locator('article').first().waitFor()
      assert.equal(await page.locator('article').count(), n)
      assert.equal(await page.locator('figure').count(), 2 * n)
      assert.equal(await page.locator('#' + mode).getAttribute('aria-current'), 'page')
      const result = await page.evaluate(async () => {
        const photos = [...document.querySelectorAll('figure img')]
        await Promise.all(
          photos.map((img) => {
            img.loading = 'eager'
            return img.decode()
          }),
        )
        for (const img of photos)
          if (img.naturalWidth !== 1920 || img.naturalHeight !== 1080)
            throw Error('Incorrect dimensions')
        for (const a of document.querySelectorAll('a[href^="#"]'))
          if (!document.getElementById(a.hash.slice(1))) throw Error(a.hash)
        return {
          urls: photos.map((img) => img.src),
          links: [...document.querySelectorAll('figcaption a[href*="?view="]')].map((a) => [
            a.href,
            a.closest('figure').querySelector('img').src,
          ]),
          overflow: document.documentElement.scrollWidth - innerWidth,
        }
      })
      assert.equal(result.overflow, 0, tag + ' overflow')
      result.links.forEach(([href, src]) => links.set(href, src))
      result.urls.forEach((src) => images.add(src))
      await shot('start')
      await act(page.locator('.slide').first())
      assert.ok(await page.locator('dialog').isVisible())
      const range = page.locator('input')
      const line = page.locator('.line')
      assert.equal(await range.inputValue(), '50')
      assert.ok(await line.isVisible())
      await shot('compare')
      const stage = await range.boundingBox()
      assert.ok(
        stage.width > 150 && stage.height > 80 && Math.abs(stage.width / stage.height - 16 / 9) < 0.002,
        tag + ' stage ' + JSON.stringify(stage),
      )
      await drag(stage, [0.5, 0.5], [0.74, 0.5])
      const value = Number(await range.inputValue())
      assert.ok(Math.abs(value - 74) < 2, tag + ' slider ' + value)
      await range.focus()
      await page.keyboard.press('ArrowLeft')
      assert.equal(Number(await range.inputValue()), value - 1)
      await use('#b')
      assert.ok(await line.isHidden())
      assert.equal(await range.inputValue(), '0')
      await use('#next')
      assert.ok((await page.locator('#label').textContent()).includes(fresh ? 'Close' : 'Night'))
      await use('#previous')
      await use('#a')
      assert.equal(await range.inputValue(), '100')
      await use('#split')
      await use('#size')
      const picture = page.locator('#picture')
      const crop = await picture.boundingBox()
      const start = await offset()
      await shot('detail')
      await drag(crop, [0.82, 0.85], [0.63, 0.63])
      const moved = await offset()
      assert.ok(moved[0] > start[0] && moved[1] > start[1], tag + ' pan ' + start + ' → ' + moved)
      assert.equal(await range.inputValue(), '50')
      if (width === 390) {
        const session = await page.context().newCDPSession(page)
        const insets = { left: 46, right: 46, bottom: 22 }
        await page.setViewportSize({ width: height, height: width })
        await session.send('Emulation.setSafeAreaInsetsOverride', { insets })
        await settle(page)
        const landscape = await picture.boundingBox()
        const rotated = await offset()
        assert.ok(Math.abs(rotated[0] + landscape.width / 2 - moved[0] - crop.width / 2) <= 1)
        assert.ok(Math.abs(rotated[1] + landscape.height / 2 - moved[1] - crop.height / 2) <= 1)
        for (const node of await page.locator('dialog button, #picture, #jump').all()) {
          const b = await node.boundingBox()
          assert.ok(
            b.x >= insets.left &&
              b.x + b.width <= height - insets.right &&
              b.y + b.height <= width - insets.bottom,
            'Obstructed viewer control ' + JSON.stringify(b),
          )
        }
        await shot('rotated')
        await session.send('Emulation.setSafeAreaInsetsOverride', { insets: {} })
        await page.setViewportSize({ width, height })
        await session.detach()
        await settle(page)
        assert.deepEqual(await offset(), moved, 'Inspection point moved on rotation')
      }
      await drag(crop, [0.5, 0.5], [0.31, 0.46])
      assert.deepEqual(await offset(), moved)
      assert.ok(Math.abs(Number(await range.inputValue()) - 31) < 2, tag + ' split after pan')
      await picture.focus()
      await page.keyboard.press('ArrowLeft')
      assert.equal((await offset())[0], Math.max(0, moved[0] - 80))
      for (let k = 0; k < 12; k++) await page.keyboard.press('ArrowUp')
      assert.equal((await offset())[1], 0)
      await use('#next')
      await offset()
      await shot('second')
      await use('#size')
      assert.deepEqual(await range.boundingBox(), stage)
      await use('#size')
      await page.keyboard.press('Escape')
      assert.ok(await page.locator('dialog').isHidden())
      await page.waitForFunction(() => document.getElementById('size').textContent === '1:1')
      await act(page.locator('#places a').last())
      await page.waitForFunction(() => location.hash.includes('underneath'))
      await shot('under')
      for (const node of await page.locator('figure .image').all()) {
        await act(node)
        const image = page.locator((await range.inputValue()) === '100' ? '#left' : '#right')
        assert.equal(await image.getAttribute('src'), await node.getAttribute('href'))
        await use('#exit')
      }
      assert.deepEqual(errors, [])
      console.log(tag, result.urls.length, stage.width, stage.height, 'pass')
    }
    await page.close()
  }
  assert.equal(images.size, 18)
  assert.equal(links.size, 12)
  if (run === 'all') {
    const page = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
      reducedMotion: 'reduce',
    })
    observe(page)
    for (const [url, shot] of links) {
      const link = new URL(url)
      const get = (k) => link.searchParams.get(k)
      await page.goto(url)
      await page.waitForFunction(() => document.querySelector('#status').hidden)
      const id = ['close', 'river', 'underneath'].indexOf(get('view'))
      const pressed = await page.evaluate(() => [
        document.body.dataset.framing,
        document.body.dataset.view,
        document.body.classList.contains('night'),
      ])
      assert.deepEqual(pressed, [get('camera') || 'evening', String(id), get('light') === 'night'])
      const expected = (get('camera') ? 'matched' : 'reframed') + '-' + get('view') + '-' + get('light')
      assert.ok(shot.endsWith(expected + '.webp'))
      checked.add(expected)
      assert.deepEqual(errors, [])
      console.log(expected, 'pass')
    }
    await page.close()
  }
  console.log(images.size, 'images', checked.size, 'live views', 'PASS')
} finally {
  await browser.close()
}
