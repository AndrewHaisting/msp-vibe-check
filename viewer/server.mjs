import { report, reportPage, reportFiles, buildInspector } from './report.mjs'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { branch, buildScene, history } from './history.mjs'
const views = ['close', 'river', 'underneath']
const lights = ['afternoon', 'night']

const staticFiles = new Map([
  ['/theme.css', ['theme.css', 'text/css']],
  ['/', ['index.html', 'text/html']],
  ['/viewer.css', ['viewer.css', 'text/css']],
  ['/viewer.js', ['viewer.js', 'text/javascript']],
])

for (const [file, type] of reportFiles) staticFiles.set('/report/' + file, ['report/' + file, type])

export async function serve({ getHistory = history, port = 0 } = {}) {
  let commits = await getHistory()
  let refreshing, data, inspector
  const server = createServer(async (request, response) => {
    function send(status, body, type = 'text/plain', cache = false) {
      response.writeHead(status, {
        'Content-Type': type + (type.startsWith('text/') ? '; charset=utf-8' : ''),
        'Cache-Control': cache ? 'private, max-age=86400, immutable' : 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'X-Frame-Options': 'SAMEORIGIN',
      })
      response.end(body)
    }
    try {
      if (request.headers.host !== '127.0.0.1:' + server.address().port ||
          request.headers['sec-fetch-site'] === 'cross-site') return send(403, 'Local viewer only')
      if (request.method !== 'GET') return send(405, 'GET only')
      const { pathname, searchParams } = new URL(request.url, 'http://127.0.0.1')
      if (pathname === '/report/') return send(200, await reportPage(), 'text/html')
      if (pathname === '/report/inspect.js') {
        inspector ??= buildInspector().then(bytes => ({ bytes, gzip: gzipSync(bytes) })).catch(error => {
          inspector = null
          throw error
        })
        const bundle = await inspector
        const compress = request.headers['accept-encoding']?.split(',').some(type => type.trim() === 'gzip')
        if (compress) response.setHeader('Content-Encoding', 'gzip')
        return send(200, compress ? bundle.gzip : bundle.bytes, 'text/javascript')
      }
      if (staticFiles.has(pathname)) {
        const [filename, mime] = staticFiles.get(pathname)
        return send(200, await readFile(new URL('./web/' + filename, import.meta.url)), mime)
      }
      if (pathname.startsWith('/report/')) {
        data ??= report()
        const journal = await data
        if (pathname === '/report/notes.json') return send(200, journal.json, 'application/json')
        const name = pathname.slice('/report/frames/'.length)
        if (pathname.startsWith('/report/frames/') && journal.files.has(name))
          return send(200, await journal.asset(name), 'image/webp', true)
        return send(404, 'Unknown report file')
      }
      const view = searchParams.get('view') || 'river'
      const light = searchParams.get('light') || 'afternoon'
      if (!views.includes(view) || !lights.includes(light)) return send(400, 'Unknown camera or lighting')
      if (pathname === '/history.json') {
        refreshing ??= getHistory(commits).finally(() => { refreshing = null })
        commits = await refreshing
        data ??= report()
        return send(200, JSON.stringify({ commits, branch, decisions: (await data).decisions }), 'application/json')
      }
      const match = /^\/scene\/([a-f0-9]{40})$/.exec(pathname)
      if (!match || !commits.some(c => c.sha === match[1])) return send(404, 'Unknown commit')
      return send(200, await readFile(await buildScene(match[1])), 'text/html', true)
    } catch (error) {
      send(500, error.message)
    }
  })

  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })
  return {
    url: 'http://127.0.0.1:' + server.address().port,
    close: () => server.close(),
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const viewer = await serve({ port: Number(process.env.PORT || 0) })
  console.log('Astra Overnighter  ' + viewer.url + '\nPress Ctrl+C to stop.')
  if (!process.argv.includes('--no-open')) {
    const command = process.platform === 'darwin' ? 'open' : 'xdg-open'
    execFile(command, [viewer.url], error => {
      if (error) console.log('Open ' + viewer.url + ' in your browser.')
    })
  }
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, async () => {
      await viewer.close()
      process.exit()
    })
  }
}
