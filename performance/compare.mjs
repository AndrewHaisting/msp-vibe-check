import { compareTurns } from './verdict.mjs'
import { execFileSync } from 'node:child_process'
import { cpus } from 'node:os'
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { distribution, profiles } from './lab.mjs'
import { uniqueShaders } from './cold.mjs'
import { serve } from '../viewer/server.mjs'

const [root, folder, profile = 'desktop'] = process.argv.slice(2)
if (!root || !folder || !profiles[profile]) throw Error('Supply baseline checkout, new output folder and optional profile')
await mkdir(folder)
const baseline = await import(pathToFileURL(resolve(root, 'viewer/server.mjs')))
const stops = {
  opening: [13.2, 1.85, 141, .094, .052],
  spill: [3.51, 25.46, 12.27, -.32, 0],
  steel: [43.32, 14.137, 105.95, -.088, -.068],
  flight: [-544.592, 100, 87.123, 1.356, -.65],
  crossing: [860.82, 2.82, -187.16, .327, -.083],
  fitting: [-695.31835, 19.3, -2039.14185, .53881, 0],
}

function externalLoad() {
  if (!['darwin', 'linux'].includes(process.platform)) return null
  const lines = execFileSync('ps', ['-A', '-o', 'pid=,ppid=,%cpu='], { encoding: 'utf8' })
  const rows = lines.trim().split('\n').map(line => line.trim().split(/\s+/).map(Number))
  const family = new Set([process.pid])
  let size
  do {
    size = family.size
    for (const [pid, parent] of rows) if (family.has(parent)) family.add(pid)
  } while (size !== family.size)
  return rows.reduce((sum, [pid, , cpu]) => family.has(pid) ? sum : sum + cpu, 0) / (100 * cpus().length)
}

async function sample({ pose, night, capture }) {
  const { renderer, world, view } = window.riverBench
  const { camera } = view
  renderer.setAnimationLoop(null)
  const gl = renderer.getContext()
  const pixel = new Uint8Array(4)
  const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  const [x, y, z, yaw, pitch] = pose
  camera.position.set(x, y, z)
  const look = angle => view.look(angle, pitch, Math.min(78, 56 / Math.min(1, camera.aspect)))
  look(yaw)
  const start = performance.now()
  await Promise.all([world.districts.prepare(camera.position, renderer.domElement.height * camera.projectionMatrix.elements[5] / 2),
    world.prepareMaps(camera.position)])
  world.update(0, night)
  world.render(camera, true)
  sync()
  const arrival = performance.now() - start
  const image = capture && renderer.domElement.toDataURL('image/webp', .95)
  const batches = []
  for (let i = 0; i < 6; i++) {
    const begin = performance.now()
    for (let j = 0; j < 5; j++) {
      look(yaw + .45 * Math.sin((i * 5 + j) * Math.PI / 15))
      world.update((i * 5 + j) / 60, night)
      world.render(camera, true)
    }
    sync()
    batches.push((performance.now() - begin) / 5)
  }
  if (gl.isContextLost() || gl.getError()) throw Error('Invalid WebGL timing')
  return { arrival, batches, image, memory: world.districts.stats.memory, programs: renderer.info.programs.length }
}

async function difference(images) {
  const pixels = await Promise.all(images.map(async url => {
    const img = new Image()
    img.src = url
    await img.decode()
    const ctx = new OffscreenCanvas(img.width, img.height).getContext('2d')
    ctx.drawImage(img, 0, 0)
    return ctx.getImageData(0, 0, img.width, img.height).data
  }))
  const [a, b] = pixels
  if (a.length !== b.length) throw Error('View size mismatch')
  let changed = 0, sum = 0
  for (let i = 0; i < a.length; i += 4) {
    const delta = Math.max(...[0, 1, 2].map(k => Math.abs(a[i + k] - b[i + k])))
    if (delta > 20) changed++
    sum += delta
  }
  return { fraction: changed * 4 / a.length, mean: sum * 4 / a.length }
}

const targets = await Promise.all([baseline.serve, serve].map(start => start({ preview: true, journal: true })))
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--disable-gpu-shader-disk-cache'] })
const report = { profile, date: new Date().toISOString(), cpu: cpus()[0].model, browser: browser.version(), samples: [], differences: {}, warnings: [] }
const references = new Map()
try {
  for (const pass of [0, 1, 2, 3]) {
    const build = pass % 2
    const page = await browser.newPage({ ...profiles[profile], reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    if (pass < 2) await uniqueShaders(page)
    await page.goto(targets[build].url)
    await page.waitForFunction(() => window.riverBench)
    const external = externalLoad()
    if (external > .25) report.warnings.push({ pass, external, reason: 'outside CPU load above a quarter of logical capacity' })
    for (const [name, pose] of Object.entries(stops)) for (const night of [false, true]) {
      const key = name + (night ? '-night' : '-day')
      const { image, batches, ...metrics } = await page.evaluate(sample, { pose, night, capture: pass < 2 })
      const timing = distribution(batches)
      const entry = { pass, build, key, external, nonceShaders: pass < 2, ...metrics, timing, spareMs: 1000 / 60 - timing.p50 }
      report.samples.push(entry)
      if (image) {
        await writeFile(folder + '/' + build + '-' + key + '.webp', Buffer.from(image.split(',')[1], 'base64'))
        if (!build) references.set(key, image)
        else {
          const diff = report.differences[key] = await page.evaluate(difference, [references.get(key), image])
          if (diff.fraction > .005 || diff.mean > 1) {
            report.warnings.push({ key, reason: 'review changed pixels' })
            process.exitCode = 1
          }
        }
      }
      if (pass >= 2) {
        const old = report.samples.find(row => row.pass === pass - 2 && row.key === key)
        if (Math.abs(timing.p50 / old.timing.p50 - 1) > .2) report.warnings.push({ build, key, reason: 'repeat drift above 20%' })
      }
    }
    if (errors.length) throw Error(errors.join('\n'))
    console.log('Completed pass', pass)
    await page.close()
  }
  report.comparison = compareTurns(report.samples)
  console.table(report.comparison.map(({ key, before, after, spareMs, signal }) => ({
    key, before: before.toFixed(2), after: after.toFixed(2), spare: spareMs.toFixed(2), signal,
  })))
  await writeFile(folder + '/report.json', JSON.stringify(report, null, 2))
  console.log(report.differences, report.warnings)
} finally {
  await browser.close()
  for (const target of targets) target.close()
}
