import { access, copyFile, mkdir } from 'node:fs/promises'
import { context } from 'esbuild'

export async function serveWorld({ port, tiles }) {
  const dir = tiles ? 'out/world-tiled' : 'out/world'
  try {
    await access(dir + '/tileset.json')
  } catch {
    throw Error('Build the world first with npm run oven -- world' + (tiles ? ' --tiles' : ''))
  }
  const app = await context(bundle(dir))
  const server = await app.serve({ servedir: dir, host: '127.0.0.1', port: Number(port ?? 0) })
  const url = 'http://127.0.0.1:' + server.port
  console.log('Viewer', url + '/')
  console.log('Debug', url + '/debug')
}

export function bundle(outdir) {
  return {
    entryPoints: ['viewer/world/main.js', 'viewer/world/index.html'],
    plugins: [{
      name: 'debug-page',
      setup(build) {
        build.onEnd(async ({ errors }) => {
          if (errors.length) return
          await mkdir(outdir + '/debug', { recursive: true })
          await copyFile(outdir + '/index.html', outdir + '/debug/index.html')
        })
      }
    }],
    loader: { '.html': 'copy' }, outdir, bundle: true, splitting: true, format: 'esm'
  }
}
