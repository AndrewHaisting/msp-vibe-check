import { access } from 'node:fs/promises'
import { context } from 'esbuild'

export async function serveWorld({ port, tiles }) {
  const dir = tiles ? 'out/world-tiled' : 'out/world'
  try {
    await access(dir + '/tileset.json')
  } catch {
    throw Error('Build the world first with npm run oven -- world' + (tiles ? ' --tiles' : ''))
  }
  const app = await context({
    entryPoints: ['viewer/world/main.js', 'viewer/world/index.html'],
    loader: { '.html': 'copy' }, outdir: dir, bundle: true, format: 'esm'
  })
  const server = await app.serve({ servedir: dir, host: '127.0.0.1', port: Number(port ?? 0) })
  console.log('Open http://127.0.0.1:' + server.port)
}
