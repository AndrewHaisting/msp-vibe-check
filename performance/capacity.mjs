import { existsSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { profiles } from './profiles.mjs'

export const stations = {
  river: [13.2, 1.85, 141, .058, .05],
  sign: [0, 14, 20, -.1, .25],
  tyler: [-677.38, 15.11, -2005.62, .239, .07],
  stone: [860.82, 2.82, -187.16, .327, -.083],
  roofs: [-460, 40, 45, 1.25, -.2],
  flight: [-460, 150, 45, 1.25, -.5],
  skyline: [-677, 400, -1500, 2.2, -.45],
}

export async function measure({ stations, frames, rounds }) {
  const bench = window.cityBench ?? window.riverBench
  const { renderer, view, aim, engine, world } = bench, { camera } = view
  const gl = renderer.getContext(), pixel = new Uint8Array(4), out = {}
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms))
  renderer.setAnimationLoop(null)
  renderer.info.autoReset = false
  let clock = 0
  for (const [name, [x, y, z, yaw, pitch]] of Object.entries(stations)) for (const night of [false, true]) {
    const draw = i => {
      clock += 1 / 60
      camera.position.set(x + i * .004, y, z)
      aim.yaw = yaw + i * .0004
      view.look(aim.yaw, pitch, camera.fov)
      renderer.info.reset()
      if (engine) {
        engine.tick(clock)
        bench.render(camera)
      } else {
        world.update(clock, night)
        world.render(camera)
      }
    }
    if (engine) bench.setTime(bench.hours[night ? 'night' : 'day'])
    const until = performance.now() + (engine ? 8000 : 1500)
    let quiet = 0
    while (performance.now() < until && quiet < 12) {
      draw(0)
      await pause(8)
      quiet = !engine || !engine.status.missing && !engine.status.pending ? quiet + 1 : 0
    }
    const flush = () => {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    }
    const costs = [], submits = []
    for (let r = 0; r < rounds; r++) {
      flush()
      const start = performance.now()
      for (let i = 0; i < frames; i++) draw(i)
      submits.push((performance.now() - start) / frames)
      flush()
      costs.push((performance.now() - start) / frames)
      await pause(20)
    }
    costs.sort((a, b) => a - b)
    submits.sort((a, b) => a - b)
    const { calls, triangles } = renderer.info.render
    out[name + (night ? ' night' : '')] = { ms: costs[costs.length >> 1], fastest: costs[0], slowest: costs.at(-1), submit: submits[submits.length >> 1], calls, triangles, settled: !engine || !engine.status.missing }
  }
  return { compact: bench.compact, width: renderer.domElement.width, height: renderer.domElement.height, stations: out }
}

export async function capacity({ url, profile, names, frames = 24, rounds = 5 }) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  try {
    const page = await browser.newPage(profiles[profile])
    const faults = []
    page.on('pageerror', error => faults.push(error.message))
    await page.goto(url)
    await page.waitForFunction(() => window.cityBench ?? window.riverBench)
    const chosen = Object.fromEntries(Object.entries(stations).filter(([name]) => !names || names.includes(name)))
    const result = await page.evaluate(measure, { stations: chosen, frames, rounds })
    if (faults.length) throw Error(faults.join('\n'))
    return result
  } finally {
    await browser.close()
  }
}

if (import.meta.main) {
  const { positionals: [output], values: { site, only, stations: names } } = parseArgs({ allowPositionals: true, options: { site: { type: 'string' }, only: { type: 'string' }, stations: { type: 'string' } } })
  if (!output?.endsWith('.json') || existsSync(output)) throw Error('Use node performance/capacity.mjs FRESH_REPORT.json [--only compact] [--stations river,tyler] [--site OTHER_CHECKOUT]')
  const { serve } = await import(pathToFileURL(join(resolve(site ?? '.'), 'viewer/server.mjs')).href)
  const server = await serve({ preview: true, journal: true }), report = { date: new Date().toISOString(), results: {} }
  for (const name of Object.keys(profiles).filter(name => !only || name === only)) {
    const result = report.results[name] = await capacity({ url: server.url, profile: name, names: names?.split(',') })
    console.log(`${name} ${result.width}×${result.height}`)
    for (const [station, { ms, fastest, slowest, submit, calls, triangles, settled }] of Object.entries(result.stations)) console.log(`  ${station.padEnd(14)} ${ms.toFixed(1)} ms (${fastest.toFixed(1)}–${slowest.toFixed(1)})  submit ${submit.toFixed(1)}  ${calls} draws  ${(triangles / 1e6).toFixed(2)} M tris${settled ? '' : '  UNSETTLED'}`)
  }
  server.close()
  writeFileSync(output, JSON.stringify(report, null, 1) + '\n', { flag: 'wx' })
  process.exit()
}
