import { mkdir } from 'node:fs/promises'
import { places } from '../scene/places/index.mjs'
import { contributions } from './contributions.mjs'
import { coreSize, quarters, localGrid } from './scenarios.mjs'
import { save, visit, withServer } from './lab.mjs'
import { fly, analyze } from './motion.mjs'

const [folder, profile = 'compact'] = process.argv.slice(2)
await mkdir(folder)
const tyler = places.find(site => site.id === 'tyler')
const [x, z, width, depth] = coreSize
const catalog = quarters(tyler, [[0, depth], [width, depth]])
const center = [x + width, z + depth / 2]
const poses = []
function segment(name, count, from, to) {
  for (let i = 0; i < count; i++) {
    const [u, v, y, yaw, pitch] = from.map((a, k) => a + (to[k] - a) * i / (count - 1))
    const [x, z] = localGrid(u + center[0], v + center[1])
    poses.push({ x, z, y, yaw, pitch, night: true, name })
  }
}
const high = [0, 0, 155, .54, -1.25]
const low = [-196, -144, 21, .54, -.2]
const far = [-268, -675, 62, 3.68, -.3]
segment('hold', 120, high, high)
segment('descend', 180, high, low)
segment('turn', 60, low, [...low.slice(0, 3), 3.68, -.2])
segment('depart', 180, [...low.slice(0, 3), 3.68, -.2], far)
segment('wait', 100, far, far)
segment('return', 180, far, high)
segment('settle', 180, high, high)
await save(folder + '/poses.json', poses)
const { baseMemory: required } = contributions(catalog, catalog.sites)
const tight = Math.ceil(required / 1048576 * .55)
for (const [name, limits] of [['normal', {}], ['pressure', { mib: tight }]]) {
  await withServer(async server => {
    const result = await visit(server, profile, async page => {
      const arrival = await page.evaluate(fly, { poses: Array(900).fill(poses[0]), untilReady: 'tyler' })
      const last = arrival.frames.at(-1)
      if (last.pending || !last.districts.tyler) throw Error('Incomplete initial settlement')
      const route = await page.evaluate(fly, { poses, fenceEvery: 10 })
      const snapshot = await page.evaluate(() => window.riverInspect.snapshot())
      const skippedRequired = Math.max(...arrival.frames.map(f => f.skippedRequired), ...route.frames.map(f => f.skippedRequired))
      return { ...route, ...analyze(route, poses), snapshot, arrival: arrival.total, skippedRequired, required, limits }
    }, { cold: false })
    await save(folder + '/' + name + '.json', result)
    const { snapshot, summary } = result
    const mounted = snapshot.sites.filter(site => site.mounted).length
    if (result.skippedRequired !== 0 || snapshot.tiles.some(t => t.admitted && !t.mounted))
      throw Error('Missing required geometry in ' + name)
    if (limits.mib && snapshot.limits.memory - snapshot.resident.memory > limits.mib * 1024 ** 2)
      throw Error('Streaming limit did not take effect')
    if (snapshot.peak > snapshot.capacity || !mounted || !limits.mib && mounted < 5 || result.frames.at(-1).pending)
      throw Error('Incomplete return or pool overflow in ' + name)
    console.log(name, result.arrival, mounted, snapshot.tiles.filter(t => t.mounted).length, snapshot.deferred,
      snapshot.memory, snapshot.skipped, summary.peakTriangles, summary.submitP95, summary.lateFrames, result.issues)
  }, { catalog: { ...catalog, limits } })
}
