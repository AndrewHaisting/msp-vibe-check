import { mkdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { profiles, save, visit, withServer } from './lab.mjs'
import { motionIssues, targets } from './targets.mjs'
import { assess, frameStats } from './score.mjs'
import { distributed, sampleSize } from './scenarios.mjs'
import { packBuildings } from '../scene/engine/pack-buildings.mjs'
import { monitorStorage } from './storage.mjs'

function route(sites) {
  const empty = [0, 1.85, 2630, Math.PI, .08]
  const home = [13.2, 1.85, 141, .09, .05]
  const tyler = sites.find(s => s.id === 'tyler')
  function street({ id, origin, floor }, phase, night = false) {
    const size = sampleSize(Number(id.split('-')[1]))
    const y = floor + (13.35761 - floor) * size + 1.65
    return { phase, night, id, at: [origin[0] - 6.56 * size, y, origin[1] + 17.4 * size, -.5388, .06] }
  }
  const tour = sites.filter(s => ['sample-1', 'sample-2'].includes(s.id))
  return [
    { phase: 'opening', at: home, still: true },
    { phase: 'opening pan', at: home },
    street(tyler, 'cold'),
    { phase: 'graco', at: [-1137, 2.30106, 62, .02, -.24], id: 'graco' },
    street(tyler, 'warm', true),
    ...tour.map(s => street(s, s.id)),
    ...(tour.length ? [street(tyler, 'after tour')] : []),
    { phase: 'return pan', at: home, hold: 582 },
    { phase: 'release', at: empty, still: true, hold: 320 },
    street(tyler, 'after eviction'),
    { phase: 'second return pan', at: home, hold: 582 },
    { phase: 'release again', at: empty, still: true, hold: 320 },
  ]
}

async function repeat(route) {
  const { renderer, world, view, display, aim } = window.riverBench
  const { info } = renderer
  const { camera } = view
  const frame = () => new Promise(requestAnimationFrame)
  const results = []
  info.autoReset = false
  renderer.setAnimationLoop(null)
  let total = 0
  for (const { phase, id, at: [x, y, z, turn, pitch], night = false, hold = 40, still } of route) {
    const frames = []
    camera.position.set(x, y, z)
    const fov = Math.min(78, 56 / Math.min(1, camera.aspect))
    const start = await frame()
    let now = start, ready, visible
    while (ready == null || now - ready < (hold - .5) * 1000 / 60) {
      if (now - start > 20000 || renderer.getContext().isContextLost()) throw Error('Unfinished ' + phase)
      const begin = performance.now()
      const settled = phase.endsWith('return pan') && frames.length >= 262
      const yaw = still || settled ? turn : turn + .42 * Math.sin(frames.length * .024)
      info.reset()
      aim.yaw = yaw
      view.look(yaw, pitch, fov)
      display(now, true)
      world.update(total++ / 60, night)
      const pending = world.render(camera)
      const submit = performance.now() - begin
      const next = await frame()
      if (!info.render.calls || !info.render.triangles || next <= now) throw Error('Invalid frame in ' + phase)
      frames.push({ interval: next - now, submit, ...info.render, ...info.memory, programs: info.programs.length })
      now = next
      if (id && world.districts.mounted[id]) visible ??= now - start
      if (!pending && (!id || visible)) ready ??= now
      if (world.status.state === 'failed') throw Error('Missing data in ' + phase)
    }
    window.gc()
    await frame()
    window.gc()
    const storage = window.storageSample?.()
    if (storage?.unknown.length) throw Error('Unknown allocation formats')
    const { stats, mounted } = world.districts
    const { inventory, residentBytes, capacity, limits } = world.districts.snapshot()
    const active = Object.keys(mounted).filter(key => mounted[key])
    results.push({
      phase, inventory, residentBytes, capacity, limits, visible, ready: ready - start, count: frames.length, active, stats, frames,
      heap: performance.memory.usedJSHeapSize, storage,
    })
  }
  return { results }
}

function score(report, name, instrumented) {
  const { results, startup } = report
  const frames = results.flatMap(row => row.frames)
  const summary = instrumented ? {} : frameStats(frames)
  if (startup) {
    summary.startupBytes = startup.transfers.reduce((total, item) => total + item.bytes, 0)
    summary.coldLoadMs = startup.ms
  }
  const issues = instrumented ? [] : [...assess(name, report, summary), ...motionIssues(summary, frames.length)]
  let last = 0, released
  for (const row of results) {
    const { phase, stats, frames } = row
    row.download = stats.received - last
    last = stats.received
    if (!instrumented) {
      row.summary = frameStats(frames)
      row.late = frames.flatMap((f, i) => f.interval > 25 ? [i] : [])
      row.slow = row.late.map(i => ({ frame: i, ...frames[i] }))
      if (row.visible && row.ready > targets.arrivalMs) issues.push(phase + ' took ' + Math.round(row.ready) + ' ms')
    }
    const { limits, capacity, residentBytes, inventory } = row
    if (stats.peak > capacity || stats.memory > limits.memory + stats.ink || stats.skippedRequired ||
      stats.draws > limits.draws || stats.shadows > limits.shadows) issues.push(phase + ' page budget')
    if (phase.endsWith('return pan') && (stats.pending || inventory.idle || row.active.includes('tyler')))
      issues.push(phase + ' retained idle pages')
    if (phase.startsWith('release')) {
      if (stats.memory !== residentBytes + inventory.retainedBytes || stats.pending ||
          stats.entries !== inventory.retained + inventory.materials || stats.tiles || stats.groundTiles)
        issues.push(phase + ' retained pages')
    }
    if (instrumented && phase.startsWith('release')) {
      const { storage } = row
      if (released) for (const kind of Object.keys(storage.count)) {
        const difference = storage[kind] - released[kind]
        if (difference > 0 || storage.count[kind] > released.count[kind])
          issues.push(phase + ' increased ' + kind + ' storage by ' + difference + ' bytes')
      }
      released = storage
    }
    if (phase === 'opening' && row.active.some(id => id === 'tyler' || id.startsWith('sample-')))
      issues.push('loaded remote copy at startup')
    if (phase === 'warm' && row.download) issues.push('missed warm cache')
    if (phase === 'after eviction' && !row.download) issues.push('no eviction before return')
    delete row.frames
  }
  return { ...report, summary, issues }
}

async function profile(server, name, steps) {
  const run = async instrumented => {
    const data = await visit(server, name, page => page.evaluate(repeat, steps),
      instrumented ? { instrument: monitorStorage } : { testStartup: true })
    return score(data, name, instrumented)
  }
  const report = await run(false)
  if (report.issues.length || report.summary.lateFrames) {
    report.retry = await run(false)
    for (const [i, row] of report.results.entries()) {
      const next = report.retry.results[i]
      if (row.late.some(frame => next.late.some(second => Math.abs(frame - second) <= 2)))
        report.retry.issues.push(row.phase + ' repeated late frame')
    }
  }
  report.allocations = await run(true)
  return report
}

const [folder, ...values] = process.argv.slice(2)
if (!folder) throw Error('Supply a new output directory and optional copy counts')
await mkdir(folder)
for (const count of values.length ? values.map(Number) : [1, 10, 100]) {
  if (!Number.isInteger(count) || count < 1) throw Error('Invalid city size')
  const catalog = distributed(count)
  const packets = [...catalog.packets.values()]
  const steps = route(catalog.sites)
  const city = {
    count, assetBytes: packets.reduce((sum, packet) => sum + packet.length, 0), files: packets.length,
    indexBytes: gzipSync(JSON.stringify([catalog.sites, packBuildings(catalog.tiles), catalog.distant])).length, steps,
  }
  await withServer(async server => {
    console.log('city', count, city.assetBytes, city.files, server.sizes)
    for (const name of Object.keys(profiles)) {
      const report = await profile(server, name, steps)
      await save(folder + '/' + count + '-' + name + '.json', { city, ...report })
      const issues = report.retry?.issues ?? report.issues
      if (issues.length || report.allocations.issues.length) process.exitCode = 1
      console.log(count, name, report.summary, report.issues, report.retry?.issues, report.allocations.issues)
      for (const { phase, download, ready, stats, summary } of report.results)
        console.log(phase, download, Math.round(ready), stats.memory, summary.lateFrames)
    }
  }, { catalog })
}
