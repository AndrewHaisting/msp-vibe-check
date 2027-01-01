import { access, cp, rm, mkdir, copyFile } from 'node:fs/promises'
import { build, context } from 'esbuild'

const world = 'oven/out/world'

function bundle(outdir) {
  return {
    entryPoints: {
      main: 'viewer/world/main.js',
      style: 'viewer/world/style.css',
      index: 'viewer/world/index.html',
      'viewer/theme': 'viewer/theme.css',
      'viewer/fonts/OFL': 'viewer/fonts/OFL.txt',
      'architecture/index': 'ARCHITECTURE.html'
    },
    loader: { '.html': 'copy', '.woff2': 'file', '.txt': 'copy' },
    outdir, bundle: true, splitting: true, format: 'esm'
  }
}

async function checkWorld() {
  try {
    await access(world + '/tileset.json')
  } catch {
    throw Error('Missing world. Run ./msp-vibe-check oven world first.')
  }
}

export async function serveWorld(port) {
  await checkWorld()
  const app = await context({ ...bundle(world), write: false })
  try {
    const server = await app.serve({ servedir: world, fallback: 'viewer/world/index.html', host: '127.0.0.1', port })
    const url = 'http://127.0.0.1:' + server.port
    console.log('Viewer', url + '/')
    console.log('Debug', url + '/debug')
    console.log('Architecture', url + '/architecture')
  } catch (error) {
    await app.dispose()
    throw error
  }
}

export async function buildSite() {
  await checkWorld()
  const site = 'viewer/out/site'
  await rm(site, { recursive: true, force: true })
  await cp(world, site, { recursive: true })
  await build({ ...bundle(site), minify: true })
  await mkdir(site + '/debug', { recursive: true })
  await copyFile(site + '/index.html', site + '/debug/index.html')
  console.log('Built', site)
}
