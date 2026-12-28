import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { profiles, visit, withServer, save } from './lab.mjs'
import { motionIssues } from './targets.mjs'
import { frameStats } from './score.mjs'
import { replay } from './route.mjs'

const [folder, mode = 'both', against] = process.argv.slice(2)
if (!folder || !['frames', 'timing', 'both'].includes(mode)) throw Error('Supply a new folder and optionally frames, timing or both, followed by a reference folder')
await mkdir(folder)
const poses = []
function leg(from, to, count) {
  for (let i = 0; i < count; i++) {
    const [x, y, z, yaw, pitch] = from.map((n, k) => n + (to[k] - n) * i / count)
    poses.push({ x, y, z, yaw, pitch })
  }
}
const river = [744, 38, -441, 2.645, -.046]
const lock = [814, 22, -152, 2.82, -.24]
const ruins = [840, 9, -81, 3.3, -.59]
const boardwalk = [858, 2, -43, 2.06, .1]
const walk = [922, 1.7, -68, 2.43, .15]
const climb = [975, 22, -123, 2.56, .12]
const theater = [1021, 24, -201, 2.57, .034]
leg(river, lock, 600)
leg(lock, ruins, 152)
leg(ruins, boardwalk, 88)
leg(boardwalk, walk, 340)
leg(walk, climb, 160)
leg(climb, theater, 184)
leg(theater, [1021, 24, -201, -.54, -.046], 100)

async function record({ steps, first }) {
  const { renderer, view, world, compact } = window.riverBench
  renderer.setAnimationLoop(null)
  const { camera } = view
  const canvas = document.createElement('canvas')
  const width = compact ? 180 : 480, height = compact ? 358 : 300
  canvas.width = width * 4
  canvas.height = height * Math.ceil(steps.length / 4)
  const ctx = canvas.getContext('2d', { alpha: false })
  for (let i = 0; i < steps.length; i++) {
    const { x, y, z, yaw, pitch, night } = steps[i]
    camera.position.set(x, y, z)
    view.look(yaw, pitch, compact ? 78 : 56)
    if (!first && !i) {
      await world.districts.prepare(camera.position, renderer.domElement.height * camera.projectionMatrix.elements[5] / 2)
      await world.prepareMaps(camera.position)
    }
    world.update((first + i) / 60, night)
    world.render(camera)
    ctx.drawImage(renderer.domElement, i % 4 * width, Math.floor(i / 4) * height, width, height)
    await new Promise(requestAnimationFrame)
  }
  if (renderer.getContext().isContextLost()) throw Error('Lost graphics during Mill District recording')
  return { image: canvas.toDataURL('image/png'), width, height }
}

async function differences({ image, old, width, height, count }) {
  const load = async source => {
    const img = new Image()
    img.src = source
    await img.decode()
    const pen = new OffscreenCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true })
    pen.drawImage(img, 0, 0)
    return pen
  }
  const a = await load(image), b = await load(old)
  const frames = []
  for (let i = 0; i < count; i++) {
    const area = [i % 4 * width, Math.floor(i / 4) * height, width, height]
    const left = a.getImageData(...area).data, right = b.getImageData(...area).data
    let changed = 0, total = 0
    for (let j = 0; j < left.length; j += 4) {
      const d = Math.max(Math.abs(left[j] - right[j]), Math.abs(left[j + 1] - right[j + 1]), Math.abs(left[j + 2] - right[j + 2]))
      if (d > 20) changed++
      total += d
    }
    frames.push({ fraction: changed / (width * height), mean: total / (width * height) })
  }
  return frames
}

await withServer(async server => {
  for (const profile of Object.keys(profiles)) for (const night of [false, true]) {
    const key = profile + (night ? '-night' : '-day')
    const path = poses.map(p => ({ ...p, night }))
    const report = await visit(server, profile, async page => {
      const result = { path, fov: profile === 'compact' ? 78 : 56 }
      if (mode !== 'frames') {
        await page.evaluate(() => {
          const { view, compact, renderer } = window.riverBench
          renderer.setAnimationLoop(null)
          view.look(0, 0, compact ? 78 : 56)
        })
        const ride = await page.evaluate(replay, path)
        result.fov = ride.fov
        result.frames = ride.frames
        result.summary = frameStats(ride.frames)
        result.issues = motionIssues(result.summary, ride.frames.length)
        if (result.issues.length || result.summary.lateFrames) process.exitCode = 1
        console.log(key, result.summary, result.issues)
      }
      if (mode !== 'timing') {
        const deltas = []
        for (let first = 0; first < path.length; first += 16) {
          const steps = path.slice(first, first + 16)
          const sheet = await page.evaluate(record, { steps, first })
          const name = '/' + key + '-' + first + '.png'
          await writeFile(folder + name, Buffer.from(sheet.image.split(',')[1], 'base64'))
          if (against) {
            const old = 'data:image/png;base64,' + await readFile(against + name, 'base64')
            deltas.push(...await page.evaluate(differences, { ...sheet, old, count: steps.length }))
          }
        }
        result.deltas = deltas
        const flags = deltas.filter(d => d.fraction > .005 || d.mean > 1)
        if (flags.length) process.exitCode = 1
        console.log(key, 'recorded', path.length, 'compared', deltas.length, 'review', flags.length)
      }
      return result
    })
    await save(folder + '/' + key + '.json', report)
  }
}, { root: process.env.RIVER_BASE })
