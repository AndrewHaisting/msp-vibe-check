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

export async function prepare() {
  const bench = window.cityBench ?? window.riverBench
  const { renderer, view, aim, engine, world } = bench, { camera } = view
  const gl = renderer.getContext(), pixel = new Uint8Array(4)
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms))
  let clock = 0, pose, night
  renderer.setAnimationLoop(null)
  renderer.info.autoReset = false
  function draw(i) {
    const [x, y, z, yaw, pitch] = pose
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
  function flush() {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  }
  function arrived() {
    if (!engine) return true
    const { missing, pending, settled = true } = engine.status
    return !missing && !pending && settled
  }
  window.capacity = {
    size: [renderer.domElement.width, renderer.domElement.height],
    async visit(next, dark) {
      pose = next
      night = dark
      if (engine) bench.setTime(bench.hours[night ? 'night' : 'day'])
      const until = performance.now() + (engine ? 12000 : 1500)
      for (let quiet = 0; performance.now() < until && quiet < 12;) {
        draw(0)
        await pause(8)
        quiet = arrived() ? quiet + 1 : 0
      }
      return arrived()
    },
    time(frames) {
      for (let i = 0; i < 4; i++) draw(i)
      flush()
      const start = performance.now()
      for (let i = 0; i < frames; i++) draw(i)
      const submit = (performance.now() - start) / frames
      flush()
      const { calls, triangles } = renderer.info.render
      return { ms: (performance.now() - start) / frames, submit, calls, triangles, memory: engine?.counts.memory, relaxed: engine?.counts.relaxed }
    },
  }
}

const middle = values => values.toSorted((a, b) => a - b)[values.length >> 1]

export async function capacity({ urls, profile, names, views = stations, frames = 24, rounds = 7 }) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
  try {
    const faults = [], pages = []
    for (const url of urls) {
      const page = await browser.newPage(profiles[profile])
      page.on('pageerror', error => faults.push(error.message))
      await page.goto(url)
      await page.waitForFunction(() => window.cityBench ?? window.riverBench)
      await page.evaluate(prepare)
      pages.push(page)
    }
    const results = urls.map(() => ({}))
    for (const [name, pose] of Object.entries(views)) {
      if (names && !names.includes(name)) continue
      for (const night of [false, true]) {
        const settled = []
        for (const page of pages) settled.push(await page.evaluate(([pose, night]) => window.capacity.visit(pose, night), [pose, night]))
        const samples = pages.map(() => [])
        for (let round = 0; round < rounds; round++) {
          const order = [...pages.keys()]
          if (round % 2) order.reverse()
          for (const i of order) samples[i].push(await pages[i].evaluate(frames => window.capacity.time(frames), frames))
        }
        samples.forEach((taken, i) => {
          const costs = taken.map(s => s.ms)
          results[i][name + (night ? ' night' : '')] = {
            ms: middle(costs), fastest: Math.min(...costs), slowest: Math.max(...costs), submit: middle(taken.map(s => s.submit)),
            calls: taken[0].calls, triangles: taken[0].triangles, memory: taken[0].memory, relaxed: taken[0].relaxed, settled: settled[i],
            ...(i && { change: middle(costs.map((ms, round) => ms - samples[0][round].ms)) }),
          }
        })
      }
    }
    if (faults.length) throw Error(faults.join('\n'))
    const [width, height] = await pages[0].evaluate(() => window.capacity.size)
    return { width, height, results }
  } finally {
    await browser.close()
  }
}

if (import.meta.main) {
  const { positionals: [output], values: { site = '.', against, only, stations: names } } = parseArgs({ allowPositionals: true, options: Object.fromEntries(['site', 'against', 'only', 'stations'].map(name => [name, { type: 'string' }])) })
  if (!output?.endsWith('.json') || existsSync(output)) throw Error('Use node performance/capacity.mjs FRESH_REPORT.json [--only compact] [--stations river,tyler] [--against OTHER_CHECKOUT]')
  const sites = against ? [against, site] : [site]
  const servers = await Promise.all(sites.map(async site => (await import(pathToFileURL(join(resolve(site), 'viewer/server.mjs')).href)).serve({ preview: true, journal: true })))
  const report = { date: new Date().toISOString(), sites, profiles: {} }
  for (const profile of Object.keys(profiles).filter(name => !only || name === only)) {
    const { width, height, results } = report.profiles[profile] = await capacity({ urls: servers.map(server => server.url), profile, names: names?.split(',') })
    console.log(`${profile} ${width}×${height}` + (against ? `  ${against} then ${site}` : ''))
    for (const station of Object.keys(results[0])) {
      const cells = results.map(result => result[station]).map(({ ms, fastest, slowest, settled }) => `${ms.toFixed(1)} ms (${fastest.toFixed(1)}–${slowest.toFixed(1)})${settled ? '' : ' UNSETTLED'}`.padEnd(22))
      const { submit, calls, triangles, change } = results.at(-1)[station]
      console.log(`  ${station.padEnd(14)} ${cells.join('')}${change === undefined ? '' : `change ${change > 0 ? '+' : ''}${change.toFixed(1)}  `}submit ${submit.toFixed(1)}  ${calls} draws  ${(triangles / 1e6).toFixed(2)} M tris`)
    }
  }
  for (const server of servers) server.close()
  writeFileSync(output, JSON.stringify(report, null, 1) + '\n', { flag: 'wx' })
  process.exit()
}
