import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { serve } from '../viewer/server.mjs'

export async function shoot(file, view = {}, compose) {
  if (!file.endsWith('.webp')) throw Error('Use a .webp filename')
  const viewer = await serve({ journal: true })
  let browser
  try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
    const page = await browser.newPage({
      reducedMotion: 'reduce', deviceScaleFactor: 1,
      viewport: { width: view.width ?? 1920, height: view.height ?? 1080 },
    })
    const failure = new Promise((_, reject) => {
      page.once('pageerror', reject)
      page.on('response', response => {
        if (response.status() >= 400) reject(Error(response.status() + ' loading ' + response.url()))
      })
    })
    await Promise.race([failure, page.goto(viewer.url)])
    await Promise.race([failure, page.waitForFunction(() => window.journalShot !== undefined)])
    if (compose) await compose(page)
    const shot = await page.evaluate(input => window.journalShot(input), view)
    const image = Buffer.from(shot.image.split(',')[1], 'base64')
    writeFileSync(file, image, { flag: 'wx' })
    return shot.view
  } finally {
    viewer.close()
    await browser?.close()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , file, recipe] = process.argv
  if (!file) throw Error('Usage: node journal/shot.mjs IMAGE.webp [VIEW.json]')
  const input = recipe ? JSON.parse(readFileSync(recipe, 'utf8')) : {}
  console.log(JSON.stringify(await shoot(file, input.view ?? input)))
}
