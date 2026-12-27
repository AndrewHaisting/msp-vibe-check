import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright-core'
import { compile } from '../scene/compile/compile.mjs'
import tylerStreet from '../scene/places/tyler-street/place.js'
import { heading, toBlock } from '../scene/tyler/frame.js'
import { serve } from '../viewer/server.mjs'
import { stations } from './capacity.mjs'
import { profiles } from './profiles.mjs'
import { assessTravel } from './score.mjs'

const across = 11, spacing = 1290
const crowdedAlready = ([x, z]) => Math.hypot(x + 655, z + 2015) < 900 || Math.hypot(x, z) < 1100
const sites = Array.from({ length: across * across }, (_, i) => {
  const at = i * 37 % (across * across), column = at % across, row = Math.floor(at / across)
  return [(column - (across - 1) / 2) * spacing + 17.3 * (i % 7), (row - (across - 1) / 2) * spacing + 23.9 * (i % 5)]
}).filter(site => !crowdedAlready(site)).map((origin, i) => ({ origin, heading: heading + i * .7 }))

export const spread = copies => Object.assign(city => {
  for (const [i, spot] of sites.slice(0, copies).entries()) tylerStreet({ place: name => city.place(`${name}@${i}`, spot) })
}, { toString: () => 'neighborhoods ' + copies + readFileSync(new URL(import.meta.url)) })

function stop({ origin, heading: turned }) {
  const [x, y, z, yaw, pitch] = stations.tyler, [u, w] = toBlock(x, z), cos = Math.cos(turned), sin = Math.sin(turned)
  return [origin[0] + u * cos + w * sin, y, origin[1] + w * cos - u * sin, yaw + turned - heading, pitch]
}

export const stops = copies => [stations.tyler, stations.river, stations.roofs, ...sites.slice(0, copies).slice(0, 5).map(stop)]

const wires = { startup: { latency: 100, megabits: 5 }, travel: { latency: 40, megabits: 25 } }

async function throttle(page, { latency, megabits }) {
  const session = await page.context().newCDPSession(page)
  await session.send('Network.enable')
  await session.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: megabits * 125000, uploadThroughput: megabits * 125000 })
  await session.send('HeapProfiler.enable')
  return session
}

function drive() {
  const { renderer, engine, view, aim, render, setTime, hours } = window.cityBench, { camera } = view
  renderer.setAnimationLoop(null)
  setTime(hours.day)
  const place = ([x, y, z, yaw, pitch]) => {
    camera.position.set(x, y, z)
    aim.yaw = yaw
    view.look(yaw, pitch, camera.fov)
  }
  let clock = 0
  async function run(pose, done) {
    const start = performance.now(), gaps = [], work = []
    let before = start
    for (;;) {
      place(pose((performance.now() - start) / 1000))
      const from = performance.now()
      engine.tick(clock += 1 / 60)
      render()
      work.push(performance.now() - from)
      await new Promise(requestAnimationFrame)
      const now = performance.now()
      gaps.push(now - before)
      before = now
      if (done((now - start) / 1000)) return { seconds: (now - start) / 1000, gap: Math.max(...gaps), late: gaps.filter(g => g > 34).length, frames: gaps.length, work: Math.max(...work) }
    }
  }
  const usage = () => ({ tiles: engine.counts.memory, ...renderer.info.memory })
  window.tour = {
    async arrive(pose) {
      let clear
      const result = await run(() => pose, seconds => {
        const { sharp, missing, pending, settled } = engine.status
        if (sharp && !missing) clear ??= seconds
        return seconds > 15 || clear !== undefined && !missing && !pending && settled
      })
      return { ...result, clear, ...usage() }
    },
    async fly(from, to, seconds) {
      let soft = 0, count = 0
      const result = await run(t => {
        const k = Math.min(1, t / seconds)
        return [from[0] + (to[0] - from[0]) * k, 60, from[2] + (to[2] - from[2]) * k, Math.atan2(from[0] - to[0], from[2] - to[2]), -.2]
      }, t => {
        count++
        if (!engine.status.sharp) soft++
        return t >= seconds
      })
      return { ...result, soft: soft / count, ...usage() }
    },
  }
}

async function startup(browser, profile, url) {
  const page = await browser.newPage(profile)
  await throttle(page, wires.startup)
  let bytes = 0
  page.on('response', response => { bytes += Number(response.headers()['content-length'] ?? 0) })
  await page.goto(url)
  await page.waitForFunction(() => performance.getEntriesByName('first view').length, null, { timeout: 40000 })
  const ms = await page.evaluate(() => performance.getEntriesByName('first view')[0].startTime)
  await page.close()
  return { ms, bytes }
}

async function travel(browser, profile, url, copies, laps) {
  const page = await browser.newPage(profile), faults = []
  page.on('pageerror', error => faults.push(error.message))
  const session = await throttle(page, wires.travel)
  await page.goto(url)
  await page.waitForFunction(() => window.cityBench && performance.getEntriesByName('warm').length, null, { timeout: 40000 })
  await page.evaluate(drive)
  const rounds = []
  for (let lap = 0; lap < laps; lap++) {
    const arrivals = []
    for (const pose of stops(copies)) arrivals.push(await page.evaluate(pose => window.tour.arrive(pose), pose))
    const from = stations.roofs, to = [from[0] - 1500, 60, from[2] - 2200]
    const flight = await page.evaluate(([from, to]) => window.tour.fly(from, to, 5), [from, to])
    await session.send('HeapProfiler.collectGarbage')
    rounds.push({ arrivals, flight, heap: await page.evaluate(() => performance.memory.usedJSHeapSize) })
  }
  await page.close()
  if (faults.length) throw Error(faults.join('\n'))
  return rounds
}

if (import.meta.main) {
  const { positionals: [output], values } = parseArgs({ allowPositionals: true, options: { sizes: { type: 'string', default: '1,10,100' }, only: { type: 'string' }, laps: { type: 'string', default: '3' } } })
  if (!output?.endsWith('.json') || existsSync(output)) throw Error('Use node performance/scale.mjs FRESH_REPORT.json [--sizes 1,10,100] [--only compact] [--laps 3]')
  const report = { date: new Date().toISOString(), wires, sizes: {} }, most = values => Math.max(...values), mb = v => (v / 1e6).toFixed(0)
  for (const size of values.sizes.split(',').map(Number)) {
    const folder = await compile({ extra: size > 1 ? spread(size - 1) : undefined, quiet: true }), facts = JSON.parse(readFileSync(join(folder, 'facts.json')))
    const server = await serve({ preview: true, journal: true, city: folder })
    const entry = report.sizes[size] = { facts, profiles: {} }
    console.log(`${size} detailed neighborhoods: ${(facts.triangles / 1e6).toFixed(1)} M source triangles, ${facts.nodes} tiles, ${mb(facts.tileBytes)} MB, ${facts.seconds} s to compile`)
    for (const [name, profile] of Object.entries(profiles).filter(([name]) => !values.only || name === values.only)) {
      const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--enable-precise-memory-info'] })
      const cold = await startup(browser, profile, server.url), rounds = await travel(browser, profile, server.url, size - 1, Number(values.laps))
      await browser.close()
      const issues = assessTravel(rounds)
      entry.profiles[name] = { cold, rounds, issues }
      console.log(`  ${name}: first view ${(cold.ms / 1000).toFixed(1)} s, ${(cold.bytes / 1e6).toFixed(2)} MB`)
      rounds.forEach(({ arrivals, flight, heap }, lap) => console.log(`    lap ${lap + 1}: clear in ${arrivals.map(a => a.clear?.toFixed(1) ?? 'never').join(' ')} s, complete in ${most(arrivals.map(a => a.seconds)).toFixed(1)} s, longest gap ${most(arrivals.map(a => a.gap)).toFixed(0)} ms, late ${arrivals.reduce((n, a) => n + a.late, 0)}/${arrivals.reduce((n, a) => n + a.frames, 0)} | flight soft ${(flight.soft * 100).toFixed(0)}% gap ${flight.gap.toFixed(0)} ms late ${flight.late}/${flight.frames} | tiles ${mb(most(arrivals.map(a => a.tiles)))} MB, ${flight.geometries} geometries, ${flight.textures} textures, heap ${mb(heap)} MB`))
      console.log('    ' + (issues.join('\n    ') || 'within targets'))
    }
    server.close()
  }
  writeFileSync(output, JSON.stringify(report, null, 1) + '\n', { flag: 'wx' })
  process.exit()
}
