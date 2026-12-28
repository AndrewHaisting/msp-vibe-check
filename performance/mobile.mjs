import { parseArgs } from 'node:util'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { route, replay } from './route.mjs'
import { frameStats, visibilityIssue } from './score.mjs'
import { inputIssues, motionIssues } from './targets.mjs'
import { withServer } from './lab.mjs'
import { poses as approach } from './approach.mjs'
import { device, phone, thermal } from './android.mjs'
import { monitorStorage } from './storage.mjs'
import { pointer } from './pointer.mjs'
import { markShaders, traceLoading, profileData, profileStart } from './profile.mjs'

const { positionals: [folder], values } = parseArgs({
  allowPositionals: true, options: {
    root: { type: 'string' }, against: { type: 'string' },
    seconds: { type: 'string', default: '300' }, storage: { type: 'boolean' },
    startup: { type: 'boolean' }, cold: { type: 'boolean' },
    touch: { type: 'boolean' }, profile: { type: 'boolean' }, reverse: { type: 'boolean' },
    routes: { type: 'string', default: 'standard,tyler-street,crossing,miller,mill-day,mill-night' },
  },
})
const seconds = Number(values.seconds)
if (!folder || !Number.isFinite(seconds) || seconds < 0) throw Error('Supply a fresh report folder and optional --seconds')
if (values.startup && values.touch) throw Error('Measure startup and touch separately')
if (values.cold && !values.startup) throw Error('Use --cold with --startup to keep marked shaders out of rides')
const paths = []
for (const name of values.routes.split(',')) {
  let frames
  if (name === 'standard') frames = route()
  else if (['tyler-street', 'miller', 'crossing'].includes(name))
    frames = route(JSON.parse(await readFile(new URL('./' + name + '.json', import.meta.url))))
  else if (['mill-day', 'mill-night'].includes(name))
    frames = approach.map(p => ({ ...p, name, night: name === 'mill-night' }))
  else throw Error('Unknown route ' + name)
  paths.push({ name, frames })
}

function init(origins) {
  if (!origins.includes(location.origin)) return
  window.mobileBench = { errors: [], hidden: document.hidden }
  const run = window.mobileBench
  const original = console.error
  console.error = function(...args) {
    run.errors.push(args.map(String).join(' ').slice(0, 300))
    original.apply(console, args)
  }
  document.addEventListener('visibilitychange', () => { run.hidden ||= document.hidden })
  window.addEventListener('error', e => run.errors.push(e.message))
  window.addEventListener('unhandledrejection', e => run.errors.push(String(e.reason)))
  if (!navigator.wakeLock) throw Error('Screen wake lock is unavailable')
  navigator.wakeLock.request('screen').then(key => { run.wake = key }, () => {})
}

async function start() {
  const next = () => new Promise(requestAnimationFrame)
  const run = window.mobileBench
  while (!window.riverBench && !run.errors.length && performance.now() < 80000) await next()
  if (run.errors.length) throw Error(run.errors.join(' '))
  if (!window.riverBench) throw Error('Viewer failed to start')
  const meter = document.querySelector('#altitude span')
  const value = meter.textContent
  const key = type => window.dispatchEvent(new KeyboardEvent(type, { key: 'e', code: 'KeyE', bubbles: true }))
  key('keydown')
  for (let i = 0; meter.textContent === value && i < 90; i++) await next()
  key('keyup')
  if (meter.textContent === value) throw Error('No response to movement')
  await next()
  const ms = performance.now()
  if (run.errors.length) throw Error(run.errors.join(' '))
  const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
  const timing = entries.filter(e => e.encodedBodySize).map(e =>
    ({ path: new URL(e.name).pathname, first: e.responseStart, end: e.responseEnd, bytes: e.encodedBodySize }))
  const transfers = entries.filter(e => e.encodedBodySize).map(e => [new URL(e.name).pathname, e.encodedBodySize])
  const { renderer, compact, view } = window.riverBench
  const { width, height } = renderer.domElement
  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
  if (!compact || !run.wake || run.wake.released || run.hidden) throw Error('Keep unlocked mobile Chrome visible')
  return { ms, transfers, timing, shaders: window.testPrograms, storage: window.storageSample?.(), bytes: transfers.reduce((n, entry) => n + entry[1], 0), width, height, compact,
    viewport: [innerWidth, innerHeight], dpr: devicePixelRatio, gpu, fov: view.camera.fov }
}

async function visit(page, server) {
  const url = server.url + '/'
  const load = await page.send('Page.navigate', { url })
  if (load.errorText) throw Error(load.errorText)
  for (let i = 0; i < 100; i++) {
    if (await page.evaluate(s => location.href === s && Boolean(window.mobileBench), url).catch(() => false)) {
      const info = await page.evaluate(start, undefined, 90000)
      if (info.transfers[0]?.[1] !== server.sizes.gzip) throw Error('Unexpected startup transfer')
      return info
    }
    await delay(200)
  }
  throw Error('Timed out starting viewer')
}

function check() {
  const { errors, hidden, wake } = window.mobileBench
  if (hidden || !wake || wake.released) throw Error('The phone lost the foreground tab')
  if (errors.length) throw Error(errors.join(' '))
  if (window.riverBench.world.status.state === 'failed') throw Error('Scenery did not load')
  return { storage: window.storageSample?.(), heap: performance.memory?.usedJSHeapSize,
    pool: window.riverBench.world.districts.stats }
}

async function run(servers) {
  await mkdir(folder)
  const save = (name, data) => writeFile(folder + '/' + name + '.json', JSON.stringify(data) + '\n')
  const hardware = await device()
  console.log(hardware)
  const report = {
    date: new Date().toISOString(), hardware, seconds, cold: Boolean(values.cold), startup: Boolean(values.startup),
    storage: Boolean(values.storage), profile: Boolean(values.profile), touch: [],
    network: { latency: 100, downloadThroughput: 625000, uploadThroughput: 625000 },
    thermal: [], visits: [], rides: [], issues: [],
  }
  await phone(servers, async page => {
    const origins = servers.map(server => server.url)
    const record = async () => {
      const row = await thermal()
      report.thermal.push(row)
      if (row.status == null && !report.issues.includes('Thermal status unavailable')) report.issues.push('Thermal status unavailable')
      if (row.status >= 3) throw Error('Android reported severe thermal throttling')
    }
    await record()
    await page.send('Page.enable')
    await page.send('Network.enable')
    await page.send('Network.setCacheDisabled', { cacheDisabled: true })
    await page.send('Network.emulateNetworkConditions', { offline: false, ...report.network })
    const hooks = [values.storage && monitorStorage, values.profile && traceLoading, values.cold && markShaders].filter(Boolean)
    const instrument = hooks.map(fn => 'if(' + JSON.stringify(origins) + '.includes(location.origin))(' + fn + ')()').join(';')
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + init + ')(' + JSON.stringify(origins) + ');' + instrument })
    const sampler = setInterval(() => record().catch(error => {
      report.issues.push(error.message)
      page.close()
    }), 30000)
    try {
      const sequence = [...servers.entries()]
      if (values.reverse) sequence.reverse()
      for (const [index, server] of sequence) {
        const build = index === 0 && servers.length > 1 ? 'control' : 'candidate'
        const info = await visit(page, server)
        console.log(build, info.width, info.height, info.gpu, info.bytes, 'bytes', Math.round(info.ms), 'ms')
        if (values.profile) await save(build + '-loading', await page.evaluate(profileData))
        const first = report.visits[0]
        if (first && ['gpu', 'width', 'height', 'fov', 'dpr'].some(k => first[k] !== info[k]))
          throw Error('The display, lens or GPU changed between builds')
        if (/swiftshader|llvmpipe|software|lavapipe|^WebKit WebGL$/i.test(info.gpu)) throw Error('Hardware GPU unconfirmed')
        if (values.cold && !info.shaders?.marked) throw Error('Shader marking failed')
        if (info.storage?.unknown.length) throw Error('Uncounted WebGL storage formats')
        report.visits.push({ build, ...info })
        if (info.ms > 10000) report.issues.push(build + ' exceeded 10 s to first movement')
        await save('report', report)
        if (values.startup) {
          await record()
          continue
        }
        if (values.touch) {
          const [width, height] = info.viewport
          const data = await pointer(page, page, { hasTouch: true, viewport: { width, height } })
          const issues = inputIssues('compact', data)
          const state = await page.evaluate(check)
          if (state.storage?.unknown.length) throw Error('Uncounted WebGL storage formats')
          report.touch.push({ build, ready: data.ready, results: data.results, state, issues })
          report.issues.push(...issues.map(issue => build + ' ' + issue))
          await save(build + '-touch', data)
          await save('report', report)
          console.log(build, data.ready, 'ms arrival', data.results.map(r => [r.phase, r.render.p95, r.next.p95]))
          await record()
          continue
        }
        let duration = 0, i = 0
        while (i < paths.length || duration < seconds * 1000) {
          const { name, frames: poses } = paths[i % paths.length]
          const id = build + '-' + i + '-' + name
          const date = new Date().toISOString()
          const fov = name.startsWith('mill-') ? 78 : info.fov
          await page.evaluate(fov => {
            const { renderer, view } = window.riverBench
            renderer.setAnimationLoop(null)
            view.look(0, 0, fov)
          }, fov)
          if (values.profile) await page.evaluate(profileStart)
          const result = await page.evaluate(replay, poses, 900000)
          if (values.profile) {
            const profile = await page.evaluate(profileData)
            if (profile.rows.length !== poses.length + 60) throw Error('Lost frame alignment in profile')
            await save(id + '-profile', profile)
          }
          const state = await page.evaluate(check)
          if (state.storage?.unknown.length) throw Error('Uncounted WebGL storage formats')
          if (!result.compact || result.width !== info.width || result.height !== info.height)
            throw Error('Resolution changed while measuring')
          if (result.fov !== fov) throw Error('Lens changed while measuring')
          const { frames } = result
          const summary = frameStats(frames)
          const issues = motionIssues(summary, frames.length)
          const visibility = visibilityIssue(frames, poses)
          if (visibility) issues.push(visibility)
          const elapsed = frames.reduce((n, f) => n + f.interval, 0)
          duration += elapsed
          await record()
          const row = { date, build, name, id, fov, elapsed, duration, frames: frames.length,
            summary, issues, state, thermal: report.thermal.at(-1) }
          report.rides.push(row)
          report.issues.push(...issues.map(issue => id + ' ' + issue))
          await save(id, { ...row, result, poses })
          await save('report', report)
          console.log(id, Math.round(duration / 1000), 's', summary.frameTimeP50.toFixed(1), 'ms median',
            summary.frameTimeP99.toFixed(1), 'ms p99', summary.lateFrames, 'late', row.thermal.status, 'thermal')
          i++
        }
      }
    } finally {
      clearInterval(sampler)
      await save('report', report)
    }
  })
  if (report.issues.length) {
    console.error(report.issues)
    process.exitCode = 1
  }
}

await withServer(async server => {
  if (values.against) await withServer(base => run([base, server]), { root: values.against })
  else await run([server])
}, { root: values.root })
