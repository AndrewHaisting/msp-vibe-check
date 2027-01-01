import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat, readFile } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

export async function serve({ a1, a2, port = 0 }) {
  const host = '127.0.0.1'
  const assets = Object.entries({ A1: a1, A2: a2 }).filter(([, path]) => path)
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
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' blob: data:; connect-src 'self' blob: data:; object-src 'none'")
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
      else res.writeHead(500).end(error.message)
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
