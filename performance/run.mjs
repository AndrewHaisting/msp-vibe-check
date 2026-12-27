import { uniqueShaders } from './cold.mjs'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { cpus, platform, release } from 'node:os'
import { createHash } from 'node:crypto'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright-core'
import { buildScene } from '../scene/build.mjs'
import { serve } from '../viewer/server.mjs'
import { route, replay } from './route.mjs'
import { assess, compare, needsReplay, summarize, timingIssue, visibilityIssue } from './score.mjs'

const { positionals: [output], values: { focus, against } } = parseArgs({
  allowPositionals: true, options: { focus: { type: 'string' }, against: { type: 'string' } },
})
const base = against && JSON.parse(readFileSync(against))
if (!output?.endsWith('.json')) throw Error('Use npm run bench -- REPORT.json [--focus FOCUS.json] [--against BASE.json]')
if (existsSync(output)) throw Error('Choose a fresh report path. Already exists: ' + output)
const poses = route(focus ? JSON.parse(readFileSync(focus)) : [])
const profiles = {
  compact: { viewport: { width: 448, height: 891 }, deviceScaleFactor: 2.25, hasTouch: true, isMobile: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
}

async function throttle(page) {
  const session = await page.context().newCDPSession(page)
  await session.send('Network.enable')
  await session.send('Network.setCacheDisabled', { cacheDisabled: true })
  await session.send('Network.emulateNetworkConditions', {
    offline: false, latency: 100, downloadThroughput: 625000, uploadThroughput: 625000,
  })
}

async function cold(page, url) {
  const nonce = await uniqueShaders(page)
  await throttle(page)
  const requests = []
  page.on('request', request => {
    if (/^https?:/.test(request.url())) requests.push(request)
  })
  const response = await page.goto(url)
  if (response.headers()['content-encoding'] !== 'gzip') throw Error('Expected gzip')
  await page.waitForSelector('#controls:not([hidden])', { state: 'attached' })
  const before = await page.textContent('#altitude span')
  await page.keyboard.down('e')
  await page.waitForFunction(value => document.querySelector('#altitude span').textContent !== value, before)
  const ms = await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve(performance.now()))))
  const transfers = await Promise.all(requests.map(async request => {
    const result = await request.response()
    const length = result?.headers()['content-length']
    if (!result?.ok() || !/^\d+$/.test(length)) throw Error('Unmeasured startup request ' + request.url())
    return { path: new URL(request.url()).pathname, bytes: Number(length) }
  }))
  return { ms, transfers, nonce, shaders: await page.evaluate(() => window.districtShaders) }
}

async function measure(browser, server, html, profile) {
  const errors = []
  async function visit(test) {
    const page = await browser.newPage(profile)
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    try {
      const result = await test(page)
      if (errors.length) throw Error(errors.join('\n'))
      return result
    } finally {
      await page.close()
    }
  }
  const load = () => visit(page => cold(page, server.url))
  const loads = [await load()]
  if (loads[0].ms > 10000) loads.push(await load())
  const play = () => visit(async page => {
    await page.route(server.url + '/', route => route.fulfill({ contentType: 'text/html', body: html }))
    await page.goto(server.url)
    await page.waitForFunction(() => window.riverBench !== undefined)
    await throttle(page)
    return Promise.race([
      page.evaluate(replay, poses),
      new Promise((_, reject) => setTimeout(() => reject(Error('Replay timed out')), 90000).unref()),
    ])
  })
  const result = await play()
  if (needsReplay(result.frames)) result.retry = (await play()).frames
  return { ...result, loads }
}

const html = await buildScene({ journal: true, assets: new Map() })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
try {
  const server = await serve({ preview: true })
  try {
    const report = {
      version: 3, warnings: [], date: new Date().toISOString(), host: [platform(), release(), cpus()[0].model],
      chrome: browser.version(), digest: createHash('sha256').update(html).digest('hex'),
      sizes: server.sizes, poses, results: {}, issues: [], measurements: [],
    }
    console.log(report.host, report.chrome, report.sizes)
    for (const [name, profile] of Object.entries(profiles)) {
      const data = await measure(browser, server, html, profile)
      const summary = summarize(data.frames, poses, data.loads, server.sizes)
      report.results[name] = { ...profile, ...data, summary }
      console.log(name, data.width + '×' + data.height, summary.startupBytes + ' startup bytes', Math.round(summary.coldLoadMs) + ' ms load',
        summary.frameTimeP99.toFixed(1) + ' ms p99', summary.peakCalls + ' draws', summary.peakTriangles + ' triangles')
      report.issues.push(...assess(name, data, summary).map(issue => name + ' ' + issue))
      const visibility = visibilityIssue(data.frames, poses) || (data.retry && visibilityIssue(data.retry, poses))
      if (visibility) report.issues.push(name + ' ' + visibility)
      if (data.loads.length > 1) report.warnings.push(name + ' retried slow load of ' + data.loads[0].ms + ' ms')
      if (data.retry) {
        const issue = timingIssue(data.frames, data.retry)
        if (issue) report.issues.push(name + ' ' + issue)
        else report.warnings.push(name + ' timing miss did not repeat')
      }
      const context = [report.date, report.digest.slice(0, 12), report.host.join(' '), data.gpu,
        'Chrome ' + report.chrome, name === 'compact' ? 'compact proxy' : 'desktop',
        profile.viewport.width + 'x' + profile.viewport.height, 'DPR ' + profile.deviceScaleFactor,
        data.width + 'x' + data.height, 'River v' + report.version + ' day to night ' + poses.length + ' frames'].join(', ')
      for (const [metric, value] of Object.entries(summary)) {
        if (!/^(bundle|startup|cold|frameTime|worst)/.test(metric)) continue
        const unit = /^(bundle|startup)/.test(metric) ? 'bytes' : /^(cold|frameTime)/.test(metric) ? 'ms' : 'count'
        const state = /^(cold|startup)/.test(metric) ? 'empty cache gzip 5 Mbps 100 ms to altitude change + RAF' : 'warm route'
        report.measurements.push({ metric, value, unit, context: context + ', ' + state })
      }
    }
    if (base) {
      report.against = base.digest
      report.warnings.push(...compare(base, report))
    }
    writeFileSync(output, JSON.stringify(report) + '\n', { flag: 'wx' })
    if (report.warnings.length) console.warn('Warnings', report.warnings)
    if (report.issues.length) {
      console.error(report.issues)
      process.exitCode = 1
    } else console.log('PASS · phone unverified')
  } finally {
    server.close()
  }
} finally {
  await browser.close()
}
