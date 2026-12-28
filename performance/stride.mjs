import { captureNear } from './capture-near.mjs'
import { writeFile, readFile, mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { profiles, withServer } from './lab.mjs'
import { viewpoints, startSeconds } from './views.mjs'
import { differences } from './difference.mjs'

const profile = process.env.RIVER_CAPTURE_PROFILE
if (profile && !Object.hasOwn(profiles, profile)) throw Error('Unknown capture profile ' + profile)
const display = profiles[profile] ?? { viewport: { width: 960, height: 540 } }
const [folder, control, selector] = process.argv.slice(2)
if (!folder || !selector) throw Error('Specify output folder, comparison folder or empty string, and a pattern for camera names')
const names = Object.keys(viewpoints).filter(name => new RegExp(selector).test(name))
if (!names.length) throw Error('No matching views')
await mkdir(folder)

async function traverse({ pose, night, flight, clock }) {
  const { renderer, world, view } = window.riverBench
  const { camera } = view
  const [x, y, z, yaw, pitch] = pose
  const portrait = renderer.domElement.height > renderer.domElement.width
  const width = portrait ? 180 : 320
  const height = Math.round(width * renderer.domElement.height / renderer.domElement.width)
  const canvas = document.createElement('canvas')
  canvas.width = width * 4
  canvas.height = height * 4
  const pen = canvas.getContext('2d', { alpha: false })
  function move(frame) {
    const d = (frame - 31.5) * .025
    camera.position.set(x + d * Math.cos(yaw), y, z + d * Math.sin(yaw))
    view.look(yaw, pitch, 56)
  }
  move(0)
  await Promise.all([
    world.prepareMaps(flight ? { x, y: Math.max(24, y), z } : camera.position),
    world.districts.prepare(camera.position, renderer.domElement.height * camera.projectionMatrix.elements[5] / 2, undefined, camera),
  ])
  world.update(clock, night)
  world.render(camera, true)
  const sheets = [], states = []
  for (let i = 0; i < 64; i++) {
    await new Promise(requestAnimationFrame)
    move(i)
    world.update(clock + i / 60, night)
    const busy = world.render(camera)
    if (renderer.getContext().isContextLost()) throw Error('Lost graphics while walking')
    states.push({ busy, near: camera.near })
    pen.drawImage(renderer.domElement, i % 4 * width, Math.floor(i % 16 / 4) * height, width, height)
    if (i % 16 === 15) sheets.push(canvas.toDataURL('image/png'))
  }
  return { width, height, sheets, states }
}

await withServer(async server => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  try {
    const page = await browser.newPage({ ...display, reducedMotion: 'reduce' })
    const errors = [], report = {}
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    await page.goto(server.url)
    await page.waitForFunction(() => Boolean(window.riverBench))
    await page.evaluate(() => window.riverBench.renderer.setAnimationLoop(null))
    const nearLimit = await captureNear(page)
    for (const name of names) for (const night of [false, true]) {
      const key = name + (night ? '-night' : '-day')
      const pose = viewpoints[name]
      const clock = startSeconds[name] ?? 0
      const flight = process.env.RIVER_MAPS !== 'auto'
      const { width, height, sheets, states } = await page.evaluate(traverse, { pose, night, flight, clock })
      if (errors.length) throw Error(errors.join('\n'))
      const deltas = []
      for (const [i, image] of sheets.entries()) {
        const file = '/' + key + '-' + (i * 16) + '.png'
        await writeFile(folder + file, Buffer.from(image.split(',')[1], 'base64'))
        if (!control) continue
        const old = 'data:image/png;base64,' + await readFile(control + file, 'base64')
        deltas.push(...await page.evaluate(differences, { image, old, width, height, count: 16 }))
      }
      const review = deltas.filter(d => d.fraction > .005 || d.mean > 1)
      if (review.length) process.exitCode = 1
      report[key] = { pose, clock, states, deltas, nearLimit, width, height, profile, maps: flight ? 'flight' : 'auto' }
      console.log(key, states.length, 'frames,', deltas.length, 'compared,', review.length, 'to review')
    }
    await writeFile(folder + '/views.json', JSON.stringify(report))
  } finally {
    await browser.close()
  }
}, { root: process.env.RIVER_BASE })
