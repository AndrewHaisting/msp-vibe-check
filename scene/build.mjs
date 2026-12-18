import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

const viewer = new URL('../viewer/', import.meta.url)

export async function buildScene() {
  const [template, css, license, bundle] = await Promise.all([
    readFile(new URL('index.html', viewer), 'utf8'),
    readFile(new URL('viewer.css', viewer), 'utf8'),
    readFile(new URL('../LICENSE', import.meta.resolve('three')), 'utf8'),
    build({
      absWorkingDir: fileURLToPath(viewer),
      entryPoints: ['main.js'],
      bundle: true,
      minify: true,
      write: false,
      loader: { '.bin': 'binary', '.glsl': 'text', '.jpg': 'dataurl', '.webp': 'dataurl', '.avif': 'dataurl' },
    }),
  ])
  return template
    .replace('THREE_LICENSE', () => license.trimEnd())
    .replace('/* CSS */', () => css)
    .replace('/* JS */', () => bundle.outputFiles[0].text)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = new URL(process.argv.includes('--export') ? '../dist/public/astra-overnighter/' : './', import.meta.url)
  const html = await buildScene()
  await mkdir(dir, { recursive: true })
  await writeFile(new URL('index.html', dir), html)
}
