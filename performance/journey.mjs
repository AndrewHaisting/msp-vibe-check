import { profiles, save, visit, withServer } from './lab.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { streetHeight } from '../scene/places/tyler/ground.js'
import { toBlock } from '../scene/places/tyler/frame.js'

const folder = process.argv[2]
if (!folder) throw Error('Supply a new results directory')
await mkdir(folder)
const ground = streetHeight(...toBlock(-661.66, -1998.2))

async function journey(ground) {
  const { renderer, world, view } = window.riverBench
  renderer.setAnimationLoop(null)
  const { camera } = view, info = renderer.info
  info.autoReset = false
  const tick = () => new Promise(requestAnimationFrame)
  const results = [], images = {}
  const street = [-661.66, ground + 1.65, -1998.2, -.5388, .06]
  const away = [13.2, 1.85, 141, .09, .05]
  let time = 0
  const quantile = (samples, fraction) => samples.slice().sort((a, b) => a - b)[Math.ceil(fraction * samples.length) - 1]
  async function segment(name, from, to, count, night = false, arrive = false, capture = false) {
    const frames = []
    let now = await tick(), start = now, ready, pending
    for (let i = 0; i < count || (arrive && (!ready || now - start < ready + 300)); i++) {
      if (now - start > 15000) throw Error('Timeout at ' + name)
      const t = Math.min(1, i / Math.max(1, count - 1))
      const [x, y, z, yaw, pitch] = from.map((n, j) => n + (to[j] - n) * t)
      camera.position.set(x, y, z)
      view.look(yaw, pitch, 56)
      info.reset()
      const then = performance.now()
      world.update(time++ / 60, night)
      pending = world.render(camera)
      const submit = performance.now() - then
      const next = await tick()
      if (renderer.getContext().isContextLost() || !info.render.calls) throw Error('Invalid frame')
      if (!pending && world.districts.mounted.tyler) ready ??= next - start
      frames.push({ ms: next - now, submit, calls: info.render.calls, triangles: info.render.triangles })
      now = next
    }
    if (/^(leave|return)/.test(name)) window.gc()
    const ms = frames.map(f => f.ms)
    results.push({ name, ready, count: frames.length, p99: quantile(ms, .99), max: Math.max(...ms),
      stalls: ms.filter(n => n > 25).length, submit99: quantile(frames.map(f => f.submit), .99),
      peakCalls: Math.max(...frames.map(f => f.calls)), peakTriangles: Math.max(...frames.map(f => f.triangles)),
      ...info.memory, programs: info.programs.length, heap: performance.memory?.usedJSHeapSize,
      mounted: world.districts.mounted, residency: world.districts.stats })
    if (capture) {
      world.update(0, night)
      world.render(camera)
      images[name] = renderer.domElement.toDataURL('image/webp', .9).split(',')[1]
    }
  }
  await segment('river', away, away, 45, false, false, true)
  await segment('first', street, street, 60, false, true)
  for (const night of [false, true]) {
    let previous = street
    for (const [height, pitch] of [[1.65, .06], [40, -.82], [150, -1.22], [400, -1.36]]) {
      const pose = [street[0], ground + height, street[2], street[3], pitch]
      await segment((night ? 'night' : 'day') + height, previous, pose, 90, night, false, true)
      previous = pose
    }
    const turn = [...previous]
    turn[3] += Math.PI
    await segment('turn-' + night, previous, turn, 36, night)
    await segment('descent-' + night, turn, street, 180, night, true)
  }
  for (let i = 1; i <= 3; i++) {
    await segment('leave' + i, away, away, 60)
    await segment('return' + i, street, street, 60, false, true)
  }
  return { results, images }
}

await withServer(async server => {
  for (const name of Object.keys(profiles)) {
    const { images, ...report } = await visit(server, name, async page => ({
      ground, ...await page.evaluate(journey, ground),
    }))
    for (const [label, data] of Object.entries(images))
      await writeFile(folder + '/' + name + '-' + label + '.webp', Buffer.from(data, 'base64'))
    await save(folder + '/' + name + '.json', report)
    console.table(report.results.map(({ name, ready, max, stalls, peakTriangles, geometries }) =>
      ({ name, ready, max, stalls, peakTriangles, geometries })))
  }
}, { root: process.argv[3] })
