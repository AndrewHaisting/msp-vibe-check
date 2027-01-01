import { chromium } from 'playwright-core'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { serve, flags } from './server.mjs'

export async function inspect(options, run) {
  const server = await serve(options)
  let browser
  try {
    browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
    page.on('pageerror', error => console.error(error))
    await page.goto(server.url)
    await page.waitForFunction(() => window.inspector || window.loadError, undefined, { timeout: 120000 })
    const error = await page.evaluate(() => window.loadError)
    if (error) throw Error(error)
    await run(page)
  } finally {
    server.close()
    await browser?.close()
  }
}

async function capture(options) {
  if (!options.out) throw Error('Specify --out <directory>')
  const poses = options.poses ? JSON.parse(await readFile(options.poses, 'utf8')) : {}
  if (Object.keys(poses).some(name => !/^[a-zA-Z0-9_-]+$/.test(name))) throw Error('Use alphanumeric pose names')
  await mkdir(options.out, { recursive: true })
  await inspect(options, async page => {
    const variants = await page.evaluate(() => inspector.variants)
    for (const [name, pose] of Object.entries({ fit: null, ...poses })) {
      await page.evaluate(p => p ? inspector.restore(p) : inspector.fit(), pose)
      for (const id of variants) {
        for (const lighting of ['day', 'night']) {
          const data = await page.evaluate(([key, night]) => {
            inspector.show(key)
            inspector.light(night)
            return inspector.screenshot()
          }, [id, lighting === 'night'])
          const path = join(options.out, [name, id, lighting].join('-') + '.png')
          await writeFile(path, Buffer.from(data.split(',')[1], 'base64'))
          console.log(path)
        }
      }
    }
  })
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.slice(2).some(arg => arg === '--help' || arg === '-h')) {
    console.log(`Save day and night PNGs using Chrome. Supply at least one slot.

  npm run capture -- [--a1 file.glb] [--a2 file.glb] --out directory [--poses poses.json]
  npm run oven -- stadium-three
  npm run capture -- --a1 out/stadium-three/master.glb --out evidence

The fitted view is included automatically. See viewer/README.md for pose JSON.
Set CHROME_PATH to use a specific Chrome executable.`)
    process.exit(0)
  }
  await capture(flags({ out: { type: 'string' }, poses: { type: 'string' } }))
}
