import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { charts } from './charts.js'

const viewer = new URL('../viewer/', import.meta.url)

async function chartTags() {
  const tags = await Promise.all(Object.entries(charts).map(async ([id, file]) => {
    const url = new URL(`assets/${file}`, import.meta.url)
    const data = await readFile(url, 'base64')
    return `<img hidden alt="" id="chart-${id}" decoding="async" src="data:image/${file.split('.').at(-1)};base64,${data}">`
  }))
  return tags.join('\n  ')
}

export async function buildScene() {
  const [template, css, license, tags, bundle] = await Promise.all([
    readFile(new URL('index.html', viewer), 'utf8'),
    readFile(new URL('viewer.css', viewer), 'utf8'),
    readFile(new URL('../LICENSE', import.meta.resolve('three')), 'utf8'),
    chartTags(),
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
    .replace('<!-- charts -->', () => tags)
    .replace('/* JS */', () => bundle.outputFiles[0].text)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = new URL(process.argv.includes('--export') ? '../dist/public/astra-overnighter/' : './', import.meta.url)
  const html = await buildScene()
  await mkdir(dir, { recursive: true })
  await writeFile(new URL('index.html', dir), html)
}
