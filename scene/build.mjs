import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, extname } from 'node:path'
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
      outdir: 'inline',
      assetNames: '[hash]',
      loader: { '.jpg': 'file', '.webp': 'file', '.avif': 'file' },
    }),
  ])
  const script = bundle.outputFiles.find(file => extname(file.path) === '.js')
  const formats = { '.webp': 'webp', '.avif': 'avif', '.jpg': 'jpeg' }
  const images = bundle.outputFiles.filter(file => file !== script).map(file => {
    const format = formats[extname(file.path)]
    if (!format) throw new Error('Unsupported scene asset ' + file.path)
    const data = Buffer.from(file.contents).toString('base64')
    return `<img hidden alt="" id="./${basename(file.path)}" src="data:image/${format};base64,${data}">`
  })
  return template
    .replace('THREE_LICENSE', () => license.trimEnd())
    .replace('/* CSS */', () => css)
    .replace('/* JS */', () => script.text)
    .replace('<!-- IMAGES -->', () => images.join('\n  '))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = new URL(process.argv.includes('--export') ? '../dist/public/astra-overnighter/' : './', import.meta.url)
  const html = await buildScene()
  await mkdir(dir, { recursive: true })
  await writeFile(new URL('index.html', dir), html)
}
