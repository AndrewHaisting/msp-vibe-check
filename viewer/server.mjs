import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { buildSite } from '../scene/build.mjs'
import { tileStore } from '../scene/compile/compile.mjs'

function acceptsGzip(header = '') {
  const encodings = header.toLowerCase().split(',').map(item => item.trim().split(/\s*;\s*q\s*=\s*/))
  const match = encodings.find(([name]) => name === 'gzip') ?? encodings.find(([name]) => name === '*')
  return match && Number(match[1] ?? 1) > 0
}

const lasting = 'public, max-age=31536000, immutable'
const compressible = /^text\//

const traceTool = fileURLToPath(new URL('../scene/compile/trace.mjs', import.meta.url))
const traceRay = ray => new Promise((resolve, reject) => execFile(process.execPath, [traceTool, ray], { timeout: 60000 }, (error, answer, complaint) => error ? reject(Error(complaint.trim().split('\n').at(-1) || error.message)) : resolve(answer.trim())))

export async function serve({ port = 0, preview = false, journal = false, city, intercept } = {}) {
  let site = await buildSite({ journal, city, authoring: true })
  const squeezed = new Map()
  const server = createServer(async (request, response) => {
    function send(status, body, type = 'text/plain', cache = 'no-store') {
      response.writeHead(status, {
        'Content-Type': type + (type.startsWith('text/') ? '; charset=utf-8' : ''),
        'Cache-Control': cache,
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'X-Frame-Options': 'SAMEORIGIN',
      })
      response.end(body)
    }
    function sendAsset(name, body, type, cache) {
      if (compressible.test(type) && acceptsGzip(request.headers['accept-encoding'])) {
        if (!squeezed.has(name)) squeezed.set(name, gzipSync(body))
        body = squeezed.get(name)
        response.setHeader('Content-Encoding', 'gzip')
      }
      response.setHeader('Vary', 'Accept-Encoding')
      response.setHeader('Content-Length', body.length)
      return send(200, body, type, cache)
    }
    try {
      if (request.headers.host !== '127.0.0.1:' + server.address().port ||
          request.headers['sec-fetch-site'] === 'cross-site') return send(403, 'Local viewer only')
      if (request.method !== 'GET') return send(405, 'GET only')
      const { pathname, searchParams } = new URL(request.url, 'http://127.0.0.1')
      if (await intercept?.(pathname, response)) return
      if (pathname === '/') {
        if (!preview) {
          site = await buildSite({ journal, city, authoring: true })
          squeezed.clear()
        }
        return sendAsset('/', Buffer.from(site.html), 'text/html', 'no-store')
      }
      if (pathname === '/trace') {
        const ray = searchParams.get('ray') ?? ''
        return /^-?[\d.]+(,-?[\d.]+){5}$/.test(ray) ? send(200, await traceRay(ray)) : send(400, 'Expected six numbers')
      }
      const asset = site.files.get(pathname.slice(1))
      if (asset) return sendAsset(pathname, asset.body, asset.type, lasting)
      const tile = /^\/city\/([0-9a-f]+\.(?:tile|json|png))$/.exec(pathname)
      if (!tile) return send(404, 'Not found')
      const body = await readFile(join(tileStore, tile[1])).catch(() => null)
      if (!body) return send(404, 'Not found')
      return sendAsset(pathname, body, tile[1].endsWith('json') ? 'application/json' : tile[1].endsWith('png') ? 'image/png' : 'application/octet-stream', lasting)
    } catch (error) {
      send(500, error.message)
    }
  })

  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })
  return {
    site,
    url: 'http://127.0.0.1:' + server.address().port,
    close: () => server.close(),
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const viewer = await serve({ port: Number(process.env.PORT || 0), preview: process.argv.includes('--preview') })
  console.log('River viewer  ' + viewer.url + '\nPress Ctrl+C to stop.')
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
