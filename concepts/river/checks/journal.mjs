import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { settle } from './pose.mjs'

const site = pathToFileURL(resolve('concepts/river/journal/index.html'))
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: 'dark',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(site.href)
  const { entries, frames, chapters } = await page.evaluate(async () => {
    const images = [...document.querySelectorAll('figure img')]
    await Promise.all(
      images.map(async (img) => {
        img.loading = 'eager'
        await img.decode()
        if (
          img.naturalWidth !== Number(img.getAttribute('width')) ||
          img.naturalHeight !== Number(img.getAttribute('height')) ||
          img.src !== img.closest('a').href
        )
          throw Error('Unexpected thumbnail ' + img.src)
      }),
    )
    const ids = [...document.querySelectorAll('[id]')].map((n) => n.id)
    if (new Set(ids).size !== ids.length) throw Error('Duplicate ID')
    for (const a of document.querySelectorAll('a[href^="#"]'))
      if (!ids.includes(a.hash.slice(1))) throw Error(a.hash)
    const logs = [...document.querySelectorAll('article')]
    let last = 0
    for (const [i, a] of logs.entries()) {
      const names = Array.from(a.querySelectorAll('dt'), (dt) => dt.textContent.trim())
      const stamp = Date.parse(a.querySelector('time').dateTime)
      if (
        !(stamp >= last) ||
        !a.querySelector('.sequence').textContent.endsWith(' ' + String(i + 1).padStart(2, '0'))
      )
        throw Error('Out of sequence at ' + a.id)
      last = stamp
      if (
        names.join('/') !== 'What was off?/How could you tell?/What did you try?/What worked?' ||
        a.querySelectorAll('dd').length !== 4
      )
        throw Error('Unexpected questions in ' + a.id)
    }
    return {
      entries: logs.length,
      frames: images.length,
      chapters: Array.from(document.querySelectorAll('section'), (s) => s.id),
    }
  })
  console.log(entries, 'decisions', frames, 'frames', chapters.length, 'chapters')
  const strip = page.locator('.chapters')
  const visible = async () =>
    strip.evaluate((row) => {
      if (document.documentElement.scrollWidth > innerWidth) throw Error('Page overflow')
      const bounds = row.getBoundingClientRect()
      return [...row.querySelectorAll('a')]
        .filter((a) => {
          const box = a.getBoundingClientRect()
          if (box.right <= bounds.left + 1 || box.left >= bounds.right - 1) return false
          if (
            box.left < bounds.left - 1 ||
            box.right > bounds.right + 1 ||
            a.scrollWidth > a.clientWidth + 1
          )
            throw Error('Partial chapter ' + a.hash + ' at ' + innerWidth + 'px')
          return true
        })
        .map((a) => a.hash.slice(1))
    })
  const next = page.locator('#next-chapters')
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1456, 910],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => scrollTo(0, 0))
    await settle(page)
    const seen = new Set(await visible())
    if (await next.isVisible()) {
      for (let n = 0; n < chapters.length && (await next.isEnabled()); n++) {
        await next.tap()
        await settle(page)
        for (const link of await visible()) seen.add(link)
      }
      assert.ok(await next.isDisabled())
      await page.locator('#previous-chapters').tap()
      await settle(page)
      assert.ok(await next.isEnabled())
    }
    assert.deepEqual([...seen], ['top', ...chapters])
    for (const id of chapters) {
      await page.locator('#' + id).evaluate((section) => section.scrollIntoView())
      await settle(page)
      assert.equal(await strip.locator('[aria-current]').getAttribute('href'), '#' + id)
      assert.ok((await visible()).includes(id), 'Current chapter hidden at ' + width + ' ' + id)
    }
    console.log(width, 'pass')
  }
  for (const width of [1456, 390]) {
    await page.setViewportSize({ width, height: 844 })
    const first = page.locator('figure a').first()
    if (width === 390) await first.tap()
    else await first.click()
    const viewer = page.locator('dialog')
    assert.ok(await viewer.isVisible())
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.locator('#count').textContent(), '2 / ' + frames)
    const image = viewer.locator('img')
    await image.evaluate((img) => img.decode())
    const sheet = page.locator('#sheet')
    if (width === 390) {
      const box = await image.boundingBox()
      assert.equal(Math.round(box.width), width, 'Fitted screenshot below viewport width')
      await image.tap({ position: { x: box.width * 0.3, y: box.height * 0.35 } })
      await settle(page)
      const [w, x] = await sheet.evaluate((el) => [el.scrollWidth, el.scrollLeft])
      assert.equal(w, 1000)
      assert.ok(Math.abs(x + width / 2 - w * 0.3) < 3, 'Tapped detail off center')
    }
    await page.locator('[data-step="-1"]').tap()
    if (width === 390) {
      await image.evaluate((img) => img.decode())
      assert.ok(
        Math.abs((await sheet.evaluate((el) => el.scrollLeft)) - 105) < 3,
        'Inspection point moved',
      )
      await page.locator('#detail').tap()
      await settle(page)
      assert.equal(Math.round((await image.boundingBox()).width), width)
    }
    assert.equal(await page.locator('#count').textContent(), '1 / ' + frames)
    await page.keyboard.press('Escape')
    assert.ok(await viewer.isHidden())
  }
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await browser.close()
}
