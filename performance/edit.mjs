import assert from 'node:assert/strict'
import { cp, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve(process.argv[2] ?? '.')
await mkdir('.overnight-viewer', { recursive: true })
const output = await mkdtemp(resolve('.overnight-viewer/edit-'))
const records = []
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
try {
  for (const scale of [1, 10, 100]) {
    const copy = join(output, String(scale))
    let imports = '', names = ''
    for (const name of ['scene', 'viewer', 'package.json', 'package-lock.json'])
      await cp(join(root, name), join(copy, name), { recursive: true })
    const { serve } = await import(pathToFileURL(join(copy, 'viewer/server.mjs')))
    const places = join(copy, 'scene/places')
    const yard = join(places, 'tyler/yard.js')
    const original = await readFile(yard, 'utf8')
    const garden = await readFile(join(places, 'graco/recipe.mjs'), 'utf8')
    const index = join(places, 'index.mjs')
    const registry = await readFile(index, 'utf8')
    for (let count = 1; count < scale; count++) {
      const name = 'garden' + count
      await mkdir(join(places, name))
      await writeFile(join(places, name, 'recipe.mjs'), garden.replaceAll('graco', name)
        .replace('[-1137, 60]', JSON.stringify([1000 + count % 15 * 400, 1000 + Math.floor(count / 15) * 400])))
      imports += "import { site as " + name + " } from './" + name + "/recipe.mjs'\n"
      names += ', ' + name
    }
    if (registry.includes('[tyler, graco]'))
      await writeFile(index, imports + registry.replace('[tyler, graco]', '[tyler, graco' + names + ']'))
    const server = await serve({ journal: true })
    const page = await browser.newPage({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' })
    try {
      async function render(reload = false) {
        if (reload) {
          const compiled = await page.evaluate(() => window.riverReload())
          if (compiled?.join() !== 'tyler') throw Error('Unexpected rebuild ' + compiled)
        } else {
          const res = await page.goto(server.url + '?view=-644,17,-2068,.54,.26,54', { timeout: 240000 })
          if (!res.ok()) throw Error(await res.text())
          await page.waitForFunction(() => window.journalShot)
        }
        return page.evaluate(async () => {
          const image = (await window.journalShot({ night: true })).image
          if (!window.riverBench.world.districts.mounted.tyler) throw Error('Tyler not mounted')
          return image
        })
      }
      const before = await render()
      const reload = await page.evaluate(() => Boolean(window.riverReload))
      const changed = reload && page.waitForResponse(response => response.url().endsWith('/districts.json'))
      const start = performance.now()
      await writeFile(yard, original.replace('x = -18, z = -68.75', 'x = -16, z = -68.75'))
      const after = await render(reload)
      const ms = performance.now() - start
      if (after === before) throw Error('No visible change')
      const { sites, tiles, compiled, rebuilt } = changed ? await (await changed).json() : {}
      if (tiles) {
        assert.deepEqual(compiled, ['tyler'])
        assert.equal(sites.filter(site => /^(graco|garden[0-9]+)$/.test(site.id)).length, scale)
        assert.deepEqual(rebuilt.sort(), ['-5,-16', '-5,-17', '-6,-16', '-6,-17'])
      }
      const result = { scale, ms, reload, sites: sites?.length, tiles: tiles?.length, compiled, rebuilt }
      records.push(result)
      await writeFile(join(output, 'report.json'), JSON.stringify(records) + '\n')
      console.log(output, JSON.stringify(result))
      for (const [key, image] of Object.entries({ before, after }))
        await writeFile(join(output, scale + key + '.webp'), Buffer.from(image.split(',')[1], 'base64'))
    } finally {
      await page.close()
      server.close()
    }
  }
} finally {
  await browser.close()
}
