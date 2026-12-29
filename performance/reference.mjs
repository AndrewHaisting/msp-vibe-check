import { needsReview, saveCapture } from './captures.mjs'
import { dates } from '../scene/environment/calendar.js'
import { captureNear } from './capture-near.mjs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { walks, compareWalks, withTrailDecks } from './walk.mjs'
import { viewpoints } from './views.mjs'
import { difference } from './difference.mjs'
import { profiles } from './lab.mjs'

const profile = process.env.RIVER_CAPTURE_PROFILE
if (profile && !Object.hasOwn(profiles, profile)) throw Error('Unknown capture profile ' + profile)
const display = profiles[profile] ?? { viewport: { width: 1600, height: 900 } }
const sun = process.env.RIVER_SUN
if (sun && !Object.hasOwn(dates, sun)) throw Error('Unknown capture sun ' + sun)
const lossless = process.env.RIVER_LOSSLESS === '1'
const [folder, against, match] = process.argv.slice(2)
if (!folder) throw Error('Supply a fresh folder, optional reference folder and optional view pattern')
await mkdir(folder)
const { serve } = await import(pathToFileURL(resolve(process.env.RIVER_BASE || '.', 'viewer/server.mjs')))
const server = await serve({ journal: true, preview: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
try {
  const page = await browser.newPage({ ...display, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  const url = new URL(server.url)
  if (sun) url.searchParams.set('sun', sun)
  await page.goto(url.href)
  await page.waitForFunction(() => Boolean(window.riverBench))
  await page.evaluate(() => window.riverBench.renderer.setAnimationLoop(null))
  const nearLimit = await captureNear(page)
  const inventory = await page.evaluate(() => {
    const { renderer, world, view } = window.riverBench
    const render = renderer.render, result = []
    renderer.render = function(scene, eye, ...args) {
      if (eye === view.camera) scene.traverse(object => {
        if (!object.geometry) return
        const { geometry, material } = object
        result.push({ name: object.name, parent: object.parent.name, material: material?.name || material?.type,
          attributes: Object.keys(geometry.attributes), vertices: geometry.attributes.position?.count,
          triangles: (geometry.index?.count ?? geometry.attributes.position?.count) / 3,
          instances: object.isInstancedMesh ? object.instanceMatrix.count : 1,
          bounds: object.boundingBox ?? geometry.boundingBox })
      })
      return render.call(this, scene, eye, ...args)
    }
    world.update(0, false)
    world.render(view.camera, true)
    renderer.render = render
    return result
  })
  await writeFile(folder + '/inventory.json', JSON.stringify(inventory, null, 2))
  const data = await walks(page)
  await writeFile(folder + '/walks.json', JSON.stringify(data))
  const measures = Object.values(data).reduce((sum, { heights }) => sum + heights.length, 0)
  console.log(Object.keys(data).length, 'routes,', measures, 'samples')
  {
    const control = against ? against + '/walks.json' : new URL('./010-routes.json', import.meta.url)
    const original = JSON.parse(await readFile(control))
    const delta = compareWalks(original, data)
    console.log('Changed constrained eye heights in millimetres', delta)
    if (process.env.RIVER_TRAIL_DECKS === '1') {
      const archived = JSON.parse(await readFile(new URL('./010-routes.json', import.meta.url)))
      const expected = withTrailDecks(archived)
      if (compareWalks(archived, original).length && compareWalks(expected, original).length)
        throw Error('Unrecognized reference route heights')
      const residual = compareWalks(expected, data)
      console.log('Differences from the trail deck survey in millimetres', residual)
      if (residual.length) process.exitCode = 1
    } else if (delta.length) process.exitCode = 1
  }
  const flight = process.env.RIVER_MAPS !== 'auto'
  const results = {}
  for (const [name, pose] of Object.entries(viewpoints)) {
    if (match && !new RegExp(match).test(name)) continue
    for (const night of [false, true]) {
      const key = name + (night ? '-night' : '-day')
      const { image, view, pixels } = await page.evaluate(async ({ pose, night, flight, lossless }) => {
        const { view } = window.riverBench
        const [x, y, z, yaw, pitch] = pose
        if (flight) await window.riverBench.world.prepareMaps({ x, y: Math.max(24, y), z })
        view.look(yaw, pitch, 56)
        const shot = await window.journalShot({ position: [x, y, z], rotation: view.camera.quaternion.toArray(), fov: 56, night })
        if (lossless) shot.pixels = window.riverBench.renderer.domElement.toDataURL('image/png')
        return shot
      }, { pose, night, flight, lossless })
      if (errors.length) throw Error(errors.join('\n'))
      results[key] = { view, nearLimit, sun, maps: flight ? 'flight' : 'auto', format: lossless ? 'png' : 'webp' }
      if (against) {
        const old = await readFile(against + '/' + key + '.webp', 'base64')
        const encoded = await page.evaluate(difference, ['data:image/webp;base64,' + old, image])
        let diff = encoded
        if (lossless) {
          const reference = await readFile(against + '/' + key + '.png', 'base64')
          diff = await page.evaluate(difference, ['data:image/png;base64,' + reference, pixels])
          results[key].encoded = encoded
        }
        results[key].diff = diff
        if (needsReview(diff)) {
          console.log('Review', key, diff)
          process.exitCode = 1
        }
      }
      const deltas = against ? [results[key].diff] : undefined
      await saveCapture(folder + '/' + key + '.webp', image, deltas)
      if (lossless) await saveCapture(folder + '/' + key + '.png', pixels, deltas)
    }
  }
  console.log(Object.keys(results).length, 'frames')
  await writeFile(folder + '/views.json', JSON.stringify(results, null, 2))
} finally {
  await browser.close()
  server.close()
}
