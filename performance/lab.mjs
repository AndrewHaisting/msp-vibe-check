import { cpus, platform, release } from 'node:os'
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { uniqueShaders } from './cold.mjs'

export const profiles = {
  compact: { viewport: { width: 448, height: 891 }, deviceScaleFactor: 2.25, hasTouch: true, isMobile: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
}

export async function throttle(page, { cache = false, rate = 625000, latency = 100 } = {}) {
  const session = await page.context().newCDPSession(page)
  await session.send('Network.enable')
  await session.send('Network.setCacheDisabled', { cacheDisabled: !cache })
  await session.send('Network.emulateNetworkConditions', {
    offline: false, latency, downloadThroughput: rate, uploadThroughput: rate,
  })
  return session
}

export function distribution(samples) {
  const sorted = samples.slice().sort((a, b) => a - b)
  if (!sorted.length || !sorted.every(Number.isFinite)) throw Error('Invalid timing samples')
  const p = fraction => sorted[Math.ceil(fraction * sorted.length) - 1]
  return { count: sorted.length, p50: p(.5), p95: p(.95), p99: p(.99), max: sorted.at(-1) }
}

export async function initialMotion(page, url) {
  const requests = []
  const track = request => {
    if (/^https?:/.test(request.url())) requests.push(request)
  }
  page.on('request', track)
  const response = await page.goto(url)
  if (response.headers()['content-encoding'] !== 'gzip') throw Error('Expected gzip')
  await page.waitForSelector('#controls:not([hidden])', { state: 'attached' })
  const before = await page.textContent('#altitude span')
  await page.keyboard.down('e')
  await page.waitForFunction(value => document.querySelector('#altitude span').textContent !== value, before)
  const ms = await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve(performance.now()))))
  page.off('request', track)
  const transfers = await Promise.all(requests.map(async request => {
    const result = await request.response()
    const length = result?.headers()['content-length']
    if (!result?.ok() || !/^\d+$/.test(length)) throw Error('Unmeasured startup request ' + request.url())
    return { path: new URL(request.url()).pathname, bytes: Number(length) }
  }))
  return { ms, transfers }
}

export async function withServer(task, { root, ...options } = {}) {
  const serverFile = root ? pathToFileURL(resolve(root, 'viewer/server.mjs')) : new URL('../viewer/server.mjs', import.meta.url)
  const { serve } = await import(serverFile)
  const server = await serve({ journal: true, preview: true, ...options })
  try {
    await task(server)
  } finally {
    server.close()
  }
}

export async function visit(server, name, task, { cold = true, limitOpening = false, testStartup = false, query = '', instrument } = {}) {
  const browser = await chromium.launch({ channel: 'chrome', args: [
    '--enable-gpu', '--disable-gpu-shader-disk-cache', '--enable-precise-memory-info', '--js-flags=--expose-gc',
  ] })
  try {
    const profile = profiles[name]
    const page = await browser.newPage(profile)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', msg => {
      if (msg.type() === 'error' || msg.text().includes('texture units')) errors.push(msg.text())
    })
    if (instrument) await page.addInitScript(instrument)
    const nonce = cold && await uniqueShaders(page)
    const session = (limitOpening || testStartup) && await throttle(page)
    let startup
    if (testStartup) {
      startup = await initialMotion(page, server.url + query)
      await page.keyboard.up('e')
    } else await page.goto(server.url + query)
    await page.waitForFunction(() => Boolean(window.riverBench))
    const display = await page.evaluate(() => {
      const { renderer, compact, view } = window.riverBench
      const gl = renderer.getContext()
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
      const { width, height } = renderer.domElement
      return { gpu, compact, width, height, fov: view.camera.fov }
    })
    const data = await task(page, session || await throttle(page))
    if (errors.length) throw Error(errors.join('\n'))
    const shaders = await page.evaluate(() => window.districtShaders)
    if (cold && !shaders) throw Error('No neighborhood fragment shader observed')
    return { date: new Date().toISOString(), profile, ...display, chrome: browser.version(),
      host: [platform(), release(), cpus()[0].model], nonce, shaders, startup, ...data }
  } finally {
    await browser.close()
  }
}

export function save(file, data) {
  return writeFile(file, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
}
