import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat, readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { pipeline } from 'node:stream/promises'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

export function flags(options = {}) {
  const file = { type: 'string' }
  const { values } = parseArgs({ options: { a1: file, a2: file, ...options } })
  if (!values.a1 && !values.a2) throw Error('Specify --a1 path.glb and/or --a2 path.glb')
  return values
}

export async function serve({ a1, a2, port = 0, share }) {
  const host = share?.host ?? '127.0.0.1'
  const assets = Object.entries(share ? { A: a1, B: a2 } : { A1: a1, A2: a2 }).filter(([, path]) => path)
  const files = new Map()
  for (const [key, path] of assets) {
    if (!/\.glb$/i.test(path) || !(await stat(path)).isFile()) throw Error('Expected a GLB file for ' + key)
    files.set('/' + key + '.glb', path)
  }
  const root = new URL('.', import.meta.url)
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL('main.js', root))],
    format: 'esm', bundle: true, write: false,
  })
  const pages = new Map([
    ['/', ['text/html', await readFile(new URL('index.html', root))]],
    ['/style.css', ['text/css', await readFile(new URL('style.css', root))]],
    ['/main.js', ['text/javascript', bundle.outputFiles[0].contents]],
    ['/assets.json', ['application/json', JSON.stringify(assets.map(([key]) => key))]],
  ])
  const server = createServer(async (req, res) => {
    const url = req.url.split('?')[0]
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' blob: data:; connect-src 'self' blob: data:; object-src 'none'")
    if (share) {
      res.setHeader('Referrer-Policy','no-referrer')
      res.setHeader('X-Frame-Options','DENY')
      if (req.headers.host !== host + ':' + port || req.method !== 'GET') return res.writeHead(404).end()
      const cookie = 'stadium=' + share.token
      if (url === '/' + share.token) return res.writeHead(303,{Location:'/','Set-Cookie':cookie+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=14400'}).end()
      if (!req.headers.cookie?.split('; ').includes(cookie)) return res.writeHead(404).end()
    }
    try {
      if (pages.has(url)) {
        const [mime, data] = pages.get(url)
        res.writeHead(200, { 'Content-Type': mime + '; charset=utf-8' }).end(data)
      } else if (files.has(url)) {
        const file = files.get(url)
        const { size } = await stat(file)
        res.writeHead(200, { 'Content-Type': 'model/gltf-binary', 'Content-Length': size })
        await pipeline(createReadStream(file), res)
      } else res.writeHead(404).end()
    } catch (error) {
      if (res.headersSent) res.destroy()
      else res.writeHead(500).end(share ? "Unavailable" : error.message)
    }
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(Number(port), host, resolve)
  })
  return {
    url: 'http://' + host + ':' + server.address().port,
    close() {
      server.close()
      server.closeAllConnections()
    },
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.slice(2).some(arg => arg === '--help' || arg === '-h')) {
    console.log(`Inspect one or two GLBs in a local browser. Supply at least one slot.

  npm run viewer -- [--a1 file.glb] [--a2 file.glb] [--port number]
  npm run oven -- stadium-three
  npm run viewer -- --a1 out/stadium-three/master.glb

Open the printed URL. The port defaults to an available local port.
See npm run capture -- --help for screenshots.`)
    process.exit(0)
  }
  const { url } = await serve(flags({ port: { type: 'string' } }))
  console.log('Open ' + url)
}
