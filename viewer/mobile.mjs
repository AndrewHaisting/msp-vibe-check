import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { createServer as socket } from 'node:net'
import { homedir } from 'node:os'
import { setTimeout as wait } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { buildScene } from '../scene/build.mjs'

function adb(...args) {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || homedir() + '/Library/Android/sdk'
  const bin = sdk + '/platform-tools/adb'
  return execFileSync(existsSync(bin) ? bin : 'adb', args, {
    encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}

export function pixel(run = adb) {
  const serial = run('-d', 'get-serialno')
  const line = run('devices', '-l').split('\n').find(row => row.split(/\s+/)[0] === serial)
  if (!line || !/^\S+\s+device\s/.test(line)) return
  const model = line.match(/\bmodel:(Pixel(?:_\w+)*)\b/)?.[1]
  if (model) return { model, run: (...args) => run('-s', serial, ...args) }
}

function listen(server, port) {
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', () => resolve(server.address().port))
  })
}

export async function reserve(ms = 45000, port = 47281) {
  const until = Date.now() + ms
  for (;;) {
    const lock = socket(connection => connection.destroy())
    try {
      await listen(lock, port)
      return () => lock.close()
    } catch (error) {
      if (error.code !== 'EADDRINUSE') throw error
      if (Date.now() >= until) return
      await wait(500)
    }
  }
}

export async function measure(html, phone, slow) {
  const path = '/' + randomUUID()
  const result = Promise.withResolvers()
  const server = createServer(async (req, res) => {
    if (req.url !== path || req.headers.host !== host) return res.writeHead(404).end()
    if (req.method === 'POST') {
      let body = ''
      try {
        for await (const chunk of req) {
          body += chunk
          if (body.length > 8192) return res.writeHead(413).end()
        }
      } catch { return res.destroy() }
      res.writeHead(204).end()
      try { result.resolve(JSON.parse(body)) } catch { result.reject(Error('Invalid report')) }
      return
    }
    if (req.method !== 'GET') return res.writeHead(405).end()
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    if (!slow) return res.end(html)
    const start = performance.now() + 100
    for (let i = 0; i < html.length && !res.destroyed; i += 12500) {
      await wait(Math.max(0, start + i / 625 - performance.now()))
      res.write(html.subarray(i, i + 12500))
    }
    res.end()
  })
  const port = await listen(server, 0)
  const host = '127.0.0.1:' + port
  const url = 'http://' + host + path
  const mapping = 'tcp:' + port
  let browser, mapped, timer
  const interrupt = () => {
    process.exitCode = 1
    result.resolve({ error: 'Interrupted' })
  }
  try {
    if (phone) {
      process.once('SIGINT', interrupt)
      process.once('SIGTERM', interrupt)
      phone.run('reverse', '--no-rebind', mapping, mapping)
      mapped = true
      phone.run('shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', url, 'com.android.chrome')
    } else {
      browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] })
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
      })
      page.on('pageerror', () => result.resolve({ error: 'Viewer script error' }))
      await page.goto(url, { waitUntil: 'commit' })
    }
    timer = setTimeout(() => result.resolve({ error: 'No foreground report within 45 seconds' }), 45000)
    return await result.promise
  } finally {
    process.off('SIGINT', interrupt)
    process.off('SIGTERM', interrupt)
    clearTimeout(timer)
    server.close()
    server.closeAllConnections()
    if (mapped) {
      try { phone.run('reverse', '--remove', mapping) }
      catch { console.error('Could not remove the temporary USB mapping', mapping) }
    }
    await browser?.close()
  }
}

async function main() {
  const html = Buffer.from(await buildScene({ benchmark: true }))
  const slow = process.argv.includes('--slow')
  let fallback = 'Physical testing disabled', report, model
  if (process.argv.includes('--pixel')) {
    const release = await reserve()
    fallback = 'Phone reserved by another process'
    if (release) {
      try {
        fallback = 'No single authorized USB Pixel'
        const phone = pixel()
        if (phone) {
          fallback = 'USB or Chrome launch failed'
          report = await measure(html, phone, slow)
          model = phone.model
          if (report.error) fallback = report.error
        }
      } catch (error) {
        if (error.code === 'ENOENT') fallback = 'ADB unavailable'
      } finally {
        release()
      }
    }
  }
  if (process.exitCode) return
  const physical = report && !report.error
  if (!physical) report = await measure(html, null, slow)
  console.log(JSON.stringify({
    device: physical ? model : 'Desktop Chrome with emulated touch and viewport',
    fallback: physical ? undefined : fallback,
    network: slow ? '5 Mbps body with 100 ms initial delay' : 'local',
    bytes: html.length, metric: 'render loop intervals, presentation unverified', ...report,
  }, null, 2))
  if (report.error || (model && !physical)) process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
