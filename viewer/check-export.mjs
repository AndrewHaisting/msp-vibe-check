// Exercise the same relative URLs as the browser, including Cloudflare's
// directory routing. Only run against a local preview.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const url = new URL(process.argv[2] || 'http://127.0.0.1:8791/astra-overnighter/')
assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname))
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', res => { if (res.status() >= 400) errors.push(res.url()) })
  await page.goto(url.href)
  const { commits } = await page.evaluate(async () => (await fetch('./history.json')).json())
  const assets = new Set(commits.map(c => c.asset).filter(Boolean))
  await page.waitForSelector('#controls')
  await page.click('#before')
  await page.click('#settings')
  await page.check('#full-history')
  assert.ok(await page.locator('#timeline').isVisible())
  for (let i = 0; i < commits.length; i++) {
    const { sha, asset } = commits[i]
    if (asset) {
      await page.waitForSelector('iframe:not([inert])[style*="visible"][data-sha="' + sha + '"][src*="' + asset + '"]')
      assert.equal(await page.locator('iframe').count(), 1)
      assert.ok(await page.locator('#notice').isHidden())
    } else await page.waitForSelector('#notice.unavailable')
    assert.equal(await page.locator('#hash').textContent(), sha.slice(0, 7))
    if (i < commits.length - 1) await page.keyboard.press('ArrowRight')
  }
  assert.deepEqual(errors, [])
  console.log('Verified', commits.length, 'commits,', assets.size, 'live scenes')
} finally {
  await browser.close()
}
