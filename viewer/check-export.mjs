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
  await page.waitForSelector('iframe[style*="visible"]')
  assert.ok(await page.locator('#notice').isHidden())
  assert.equal(await page.locator('#dock button').count(), 2)
  await page.click('#dock [data-light=night]')
  assert.equal(await page.locator('#dock [aria-pressed=true]').getAttribute('data-light'), 'night')
  assert.deepEqual(errors, [])
  console.log('Verified the exported scene')
} finally {
  await browser.close()
}
