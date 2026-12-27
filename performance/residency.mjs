import { mkdir } from 'node:fs/promises'
import { profiles, save, visit, withServer } from './lab.mjs'
import { monitorStorage } from './storage.mjs'

async function inspect(sites) {
  const { renderer, world, view } = window.riverBench
  const { info } = renderer
  info.autoReset = false
  renderer.setAnimationLoop(null)
  const frame = () => new Promise(requestAnimationFrame)
  const results = []
  let time = 0
  async function visit(label, point, minimum) {
    const [x, y, z, yaw, pitch] = point
    view.camera.position.set(x, y, z)
    view.look(yaw, pitch, 56)
    const start = performance.now()
    let dirty, count = 0
    do {
      const now = await frame()
      info.reset()
      world.update(time++ / 60, false)
      dirty = world.render(view.camera)
      if (renderer.getContext().isContextLost() || now - start > 25000) throw Error('Invalid visit ' + label)
      count++
    } while (dirty || count < minimum)
    await frame()
    window.gc()
    await frame()
    window.gc()
    const storage = window.storageSample()
    if (storage.unknown.length) throw Error('Missing storage formats ' + storage.unknown)
    results.push({ label, count, storage, ...info.memory, programs: info.programs.length,
      heap: performance.memory.usedJSHeapSize, residency: world.districts.stats,
      mounted: Object.keys(world.districts.mounted).filter(key => world.districts.mounted[key]) })
  }

  const home = [13.2, 1.85, 141, .09, .05]
  await visit('opening', home, 30)
  for (const [name, point, frames = 30] of sites) await visit(name, point, frames)
  await visit('release', home, 320)
  return { results }
}

const [folder, root] = process.argv.slice(2)
if (!folder) throw Error('Supply a new output directory [path to baseline checkout]')
await mkdir(folder)
const street = [-661.66, 15.00761, -1998.2, -.5388, .06]
const caseLight = [-695.31835, 19.3, -2039.14185, .53881, 0]
const park = [-1137, 2.30106, 62, .02, -.24]
const steps = [['street', street], ['fittings', caseLight], ['other', park],
  ['back', street], ['from above', [-661.66, 413.35761, -1998.2, -.5388, -1.36]],
  ['landing', street], ['park', park], ['return', street]]
await withServer(async server => {
  for (const name of Object.keys(profiles)) {
    const report = await visit(server, name, page => page.evaluate(inspect, steps), { instrument: monitorStorage })
    await save(folder + '/' + name + '.json', report)
    const mib = size => (size / (1024 * 1024)).toFixed(1)
    console.table(report.results.map(({ label, heap, residency, storage: { buffer, texture, renderbuffer, total } }) => ({
      label, heap: mib(heap), geometry: mib(residency?.memory ?? 0), buffer: mib(buffer), texture: mib(texture),
      surfaces: mib(renderbuffer), storage: mib(total),
    })))
  }
}, { root })
