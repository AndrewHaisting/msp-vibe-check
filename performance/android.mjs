import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { access } from 'node:fs/promises'
import { homedir } from 'node:os'
import { setTimeout as delay } from 'node:timers/promises'

const installed = (process.env.ANDROID_HOME ?? homedir() + '/Library/Android/sdk') + '/platform-tools/adb'
const binary = process.env.ADB ?? (await access(installed).then(() => installed, () => 'adb'))
async function adb(...args) {
  const { stdout } = await promisify(execFile)(binary, args, { timeout: 12000 })
  return stdout.trim()
}

export async function thermal() {
  const [service, battery] = await Promise.all(['thermalservice', 'battery'].map(name => adb('shell', 'dumpsys', name)))
  const status = service.match(/Thermal Status:\s*(\d+)/)?.[1]
  const sensor = battery.match(/temperature:\s*(\d+)/)?.[1]
  return { at: new Date().toISOString(), status: status == null ? null : Number(status),
    batteryC: sensor == null ? null : Number(sensor) / 10 }
}

export async function device() {
  const [model, android, version] = await Promise.all([
    adb('shell', 'getprop', 'ro.product.model'),
    adb('shell', 'getprop', 'ro.build.version.release'),
    adb('shell', 'dumpsys', 'package', 'com.android.chrome'),
  ])
  return { model, android, chrome: version.match(/versionName=([\d.]+)/)?.[1] }
}

async function session(page) {
  const socket = new WebSocket(page.webSocketDebuggerUrl)
  const requests = new Map()
  let sequence = 0
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = () => reject(Error('Cannot connect to Chrome'))
  })
  socket.onmessage = event => {
    const { id, result, error } = JSON.parse(event.data)
    const request = requests.get(id)
    if (!request) return
    requests.delete(id)
    clearTimeout(request.timer)
    if (error) request.reject(Error(error.message))
    else request.resolve(result)
  }
  socket.onclose = () => {
    for (const request of requests.values()) {
      clearTimeout(request.timer)
      request.reject(Error('Lost the benchmark tab'))
    }
    requests.clear()
  }
  function send(method, params = {}, timeout = 30000) {
    return new Promise((resolve, reject) => {
      if (socket.readyState !== 1) return reject(Error('Closed the benchmark tab'))
      const id = ++sequence
      const timer = setTimeout(() => {
        requests.delete(id)
        reject(Error('Timed out in ' + method))
      }, timeout)
      requests.set(id, { resolve, reject, timer })
      socket.send(JSON.stringify({ id, method, params }))
    })
  }
  async function evaluate(fn, args, timeout) {
    const expression = '(' + fn + ')(' + (args === undefined ? '' : JSON.stringify(args)) + ')'
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true,
    }, timeout)
    if (exceptionDetails) throw Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  async function waitForFunction(fn, args, { timeout = 30000 } = {}) {
    const end = performance.now() + timeout
    while (!await evaluate(fn, args)) {
      if (performance.now() > end) throw Error('Timed out waiting for the benchmark')
      await delay(50)
    }
  }
  return { send, evaluate, waitForFunction, close: () => socket.close() }
}

export async function phone(servers, work) {
  const [server] = servers
  const urls = servers.map(s => s.url + '/')
  const reversed = []
  const entry = server.url + '/display-check'
  if (!/^http:\/\/127\.0\.0\.1:\d+\/(?:display-check)?$/.test(entry)) throw Error('Use a local benchmark landing page')
  const debug = await adb('forward', 'tcp:0', 'localabstract:chrome_devtools_remote')
  const address = 'http://127.0.0.1:' + debug
  let tab, page
  let interrupted = false
  const stop = () => {
    interrupted = true
    page?.close()
    process.exitCode = 1
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  async function tabs() {
    const response = await fetch(address + '/json/list', { signal: AbortSignal.timeout(3000) })
    return response.json()
  }
  try {
    for (const url of urls) {
      const port = 'tcp:' + new URL(url).port
      await adb('reverse', '--no-rebind', port, port)
      reversed.push(port)
    }
    await adb('shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', entry, 'com.android.chrome')
    for (let i = 0; i < 100; i++) {
      tab = (await tabs().catch(() => [])).find(p => p.type === 'page' && p.url === entry)
      if (tab) break
      await delay(200)
    }
    if (!tab) throw Error('Open Chrome on the unlocked phone and retry')
    page = await session(tab)
    if (interrupted) throw Error('Benchmark interrupted')
    await page.waitForFunction(() => document.visibilityState === 'visible', null, { timeout: 120000 })
    await work(page)
  } finally {
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
    try {
      page?.close()
      if (tab && (await tabs()).some(t => t.id === tab.id && [entry, ...urls].includes(t.url)))
        await fetch(address + '/json/close/' + encodeURIComponent(tab.id))
    } finally {
      for (const port of reversed) await adb('reverse', '--remove', port).catch(() => {})
      await adb('forward', '--remove', 'tcp:' + debug)
    }
  }
}
