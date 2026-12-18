import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { buildScene } from './scene.mjs'

const staticFiles = new Map([
  ['/theme.css', ['theme.css', 'text/css']],
  ['/', ['index.html', 'text/html']],
  ['/viewer.css', ['viewer.css', 'text/css']],
  ['/viewer.js', ['viewer.js', 'text/javascript']],
])

export async function serve({ port = 0 } = {}) {
  const server = createServer(async (request, response) => {
    function send(status, body, type = 'text/plain') {
      response.writeHead(status, {
        'Content-Type': type + (type.startsWith('text/') ? '; charset=utf-8' : ''),
        'Cache-Control': 'no-store',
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
      const { pathname } = new URL(request.url, 'http://127.0.0.1')
      if (staticFiles.has(pathname)) {
        const [filename, mime] = staticFiles.get(pathname)
        return send(200, await readFile(new URL('./web/' + filename, import.meta.url)), mime)
      }
      if (pathname === '/scene/') return send(200, await readFile(await buildScene()), 'text/html')
      return send(404, 'Not found')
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
