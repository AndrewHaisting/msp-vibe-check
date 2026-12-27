import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { cpus, platform, release } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { capacity } from './capacity.mjs'
import { profiles } from './profiles.mjs'
import { replay, route } from './route.mjs'
import { assess, bySegment, summarize, visibilityIssue } from './score.mjs'

const { positionals: [output], values: { focus, site, only, segments, skipLoad } } = parseArgs({
  allowPositionals: true, options: { focus: { type: 'string' }, site: { type: 'string' }, only: { type: 'string' }, segments: { type: 'string' }, skipLoad: { type: 'boolean' } },
})
if (!output?.endsWith('.json')) throw Error('Use npm run bench -- REPORT.json [--only compact] [--segments river,climb] [--focus FOCUS.json] [--site OTHER_CHECKOUT] [--skipLoad]')
if (existsSync(output)) throw Error('Choose a fresh report path. Already exists: ' + output)
const { serve } = await import(pathToFileURL(join(resolve(site ?? '.'), 'viewer/server.mjs')).href)
const poses = route(segments?.split(','), focus ? JSON.parse(readFileSync(focus)) : [])
const rate = { offline: false, latency: 100, downloadThroughput: 625000, uploadThroughput: 625000 }

async function throttle(page) {
  const session = await page.context().newCDPSession(page)
  await session.send('Network.enable')
  await session.send('Network.setCacheDisabled', { cacheDisabled: true })
  await session.send('Network.emulateNetworkConditions', rate)
}

async function visit(browser, profile, url, test) {
  const page = await browser.newPage(profile), errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  try {
    await throttle(page)
    const result = await test(page, url)
    if (errors.length) throw Error(errors.join('\n'))
    return result
  } finally {
    await page.close()
  }
}

async function cold(page, url) {
  const arrivals = []
  page.on('response', response => arrivals.push([Date.now(), Number(response.headers()['content-length'] ?? 0)]))
  await page.goto(url, { waitUntil: 'commit' })
  await page.waitForSelector('#controls:not([hidden])', { state: 'attached' })
  const before = await page.textContent('#altitude span')
  await page.keyboard.down('e')
  await page.waitForFunction(value => document.querySelector('#altitude span').textContent !== value, before)
  const { coldLoadMs, origin } = await page.evaluate(() => ({ coldLoadMs: performance.getEntriesByName('first view')[0]?.startTime ?? performance.now(), origin: performance.timeOrigin }))
  return { coldLoadMs, startupBytes: arrivals.reduce((sum, [time, bytes]) => time <= origin + coldLoadMs ? sum + bytes : sum, 0) }
}

const journey = async (page, url) => {
  await page.goto(url)
  await page.waitForFunction(() => window.cityBench ?? window.riverBench)
  return page.evaluate(replay, poses)
}

const open = () => chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
const plain = await serve({ preview: true }), instrumented = await serve({ preview: true, journal: true })
const report = { version: 4, date: new Date().toISOString(), host: [platform(), release(), cpus()[0].model], site: site ? 'baseline' : 'current', segments: [...new Set(poses.map(p => p.name))], results: {}, issues: [] }
try {
  for (const [name, profile] of Object.entries(profiles).filter(([name]) => !only || name === only)) {
    const browser = await open()
    report.chrome = browser.version()
    const loads = skipLoad ? undefined : await visit(browser, profile, plain.url, cold)
    const data = await visit(browser, profile, instrumented.url, journey)
    await browser.close()
    const costs = (await capacity({ urls: [instrumented.url], profile: name, names: ['river', 'stone', 'roofs', 'flight'], rounds: 5 })).results[0]
    const summary = summarize(data.frames), legs = bySegment(data.frames, poses)
    report.results[name] = { ...data, frames: undefined, loads, costs, summary, legs }
    report.issues.push(...assess(name, { ...data, loads, costs, summary }).map(issue => name + ' ' + issue))
    const hidden = visibilityIssue(data.frames, poses)
    if (hidden) report.issues.push(name + ' ' + hidden)
    const f = v => v?.toFixed(1) ?? '–'
    console.log(`${name} ${data.width}×${data.height}`, loads ? `startup ${(loads.startupBytes / 1e6).toFixed(2)} MB in ${Math.round(loads.coldLoadMs)} ms` : '')
    console.log('  cost    ', Object.entries(costs).map(([view, { fastest }]) => `${view} ${fastest.toFixed(1)}`).join('  '), 'ms')
    for (const [leg, s] of [['all', summary], ...Object.entries(legs)]) console.log(`  ${leg.padEnd(8)} frame p99 ${f(s.frameTimeP99)} max ${f(s.frameTimeMax)}  gpu p50 ${f(s.gpuP50)} p95 ${f(s.gpuP95)}  submit p95 ${f(s.submitP95)} max ${f(s.submitMax)}  ${s.peakCalls} draws  ${(s.peakTriangles / 1e6).toFixed(2)} M tris  missing ${s.framesMissing}`)
  }
} finally {
  plain.close()
  instrumented.close()
}
writeFileSync(output, JSON.stringify(report, null, 1) + '\n', { flag: 'wx' })
console.log(report.issues.length ? report.issues : 'PASS · phone unverified')
process.exit(report.issues.length ? 1 : 0)
