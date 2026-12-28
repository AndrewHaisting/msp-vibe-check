import { execFile } from 'node:child_process'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { buildScene, compileCity } from '../scene/build.mjs'

function acceptsGzip(header = '') {
  const encodings = header.toLowerCase().split(',').map(item => item.trim().split(/\s*;\s*q\s*=\s*/))
  const match = encodings.find(([name]) => name === 'gzip') ?? encodings.find(([name]) => name === '*')
  return match && Number(match[1] ?? 1) > 0
}

export async function serve({ port = 0, preview = false, journal = false, catalog } = {}) {
  const assets = new Map()
  const development = !preview && !catalog
  let refresh
  function districts() {
    refresh ??= compileCity((name, body) => assets.set(name, { body, type: 'application/octet-stream' }))
      .finally(() => { refresh = null })
    return refresh
  }
  const html = preview ? Buffer.from(await buildScene({ journal, assets, catalog })) : null
  const gzip = preview ? gzipSync(html) : null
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
      if (development && pathname === '/districts.json')
        return send(200, JSON.stringify(await districts()), 'application/json')
      if (pathname === '/') {
        if (!preview) return send(200, await buildScene({ journal, assets, catalog, development }), 'text/html')
        const compressed = acceptsGzip(request.headers['accept-encoding'])
        const body = compressed ? gzip : html
        response.setHeader('Vary', 'Accept-Encoding')
        response.setHeader('Content-Length', body.length)
        if (compressed) response.setHeader('Content-Encoding', 'gzip')
        return send(200, body, 'text/html')
      }
      const asset = assets.get(pathname.slice(1))
      if (!asset) return send(404, 'Not found')
      response.setHeader('Content-Length', asset.body.length)
      return send(200, asset.body, asset.type)
    } catch (error) {
      send(500, error.message)
    }
  })

  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })
  return {
    sizes: preview ? { raw: html.length, gzip: gzip.length } : null,
    url: 'http://127.0.0.1:' + server.address().port,
    close: () => server.close(),
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const viewer = await serve({ port: Number(process.env.PORT || 0), preview: process.argv.includes('--preview') })
  if (viewer.sizes) {
    console.log('Prebuilt scene (bytes)', viewer.sizes, '— restart after edits')
  }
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
