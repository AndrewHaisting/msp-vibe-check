import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, extname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const viewer = new URL('../viewer/', import.meta.url)

function textureStream(assets) {
  const images = new Map()
  function asset(id, body, type) {
    const hash = createHash('sha256').update(body).digest('hex').slice(0, 16)
    const name = hash + '-' + id
    assets.set(name, { body, type })
    return './' + name
  }
  const plugin = {
    name: 'river-assets',
    setup(builder) {
      builder.onLoad({ filter: /\/districts\/[^/]+\.js$/ }, async ({ path, suffix }) => {
        if (suffix !== '?district') return
        if (!assets) return {
          resolveDir: dirname(path),
          contents: `export default () => import("./${basename(path)}")`,
        }
        const bundle = await build({
          entryPoints: [path], bundle: true, format: 'esm', minify: true, target: 'es2022', write: false,
          loader: { '.webp': 'dataurl', '.jpg': 'dataurl', '.avif': 'dataurl', '.bin': 'binary', '.glsl': 'text' },
        })
        const url = asset(basename(path), bundle.outputFiles[0].contents, 'text/javascript')
        return { contents: `export default retry => { const url = "${url}" + (retry ? "?retry=" + retry : ""); return import(url) }` }
      })
      builder.onLoad({ filter: /\.(jpg|webp|avif)$/ }, async ({ path }) => {
        const id = basename(path)
        if (!/^[\w.-]+$/.test(id) || images.has(id)) throw new Error('Invalid or duplicate asset ' + id)
        if (assets && (id === 'sky.jpg' || id === 'sky.avif')) {
          const body = await readFile(path)
          const url = asset(id, body, id === 'sky.jpg' ? 'image/jpeg' : 'image/avif')
          return { loader: 'js', contents: `export default "${url}"` }
        }
        images.set(id, path)
        return {
          loader: 'js',
          contents: `export default new Promise(resolve=>riverImages.set("${id}",resolve))`,
        }
      })
    },
  }
  async function scripts(code) {
    const order = [...images.keys()].sort()
    const priority = (id) => {
      if (id === 'sky.avif') return 0
      if (!id.endsWith('.avif')) return 1
      return id === 'meridian.avif' ? 2 : 3
    }
    order.sort((a, b) => priority(a) - priority(b))
    const packets = await Promise.all(
      order.map(async (id) => {
        const mime = extname(id) === '.jpg' ? 'jpeg' : extname(id).slice(1)
        const data = await readFile(images.get(id), 'base64')
        return `riverImages.get("${id}")("data:image/${mime};base64,${data}");riverImages.delete("${id}")`
      }),
    )
    return ['const riverImages = new Map();' + code, ...packets].join('</script><script>')
  }
  return { plugin, scripts }
}

export async function buildScene({ journal = false, assets } = {}) {
  const { plugin, scripts } = textureStream(assets)
  const [template, css, license, bundle] = await Promise.all([
    readFile(new URL('index.html', viewer), 'utf8'),
    readFile(new URL('viewer.css', viewer), 'utf8'),
    readFile(new URL('../LICENSE', import.meta.resolve('three')), 'utf8'),
    build({
      absWorkingDir: fileURLToPath(viewer),
      entryPoints: ['main.js'],
      bundle: true,
      define: { JOURNAL_CAPTURE: JSON.stringify(journal) },
      target: 'es2022',
      minify: true,
      write: false,
      loader: { '.bin': 'binary', '.glsl': 'text' },
      plugins: [plugin],
    }),
  ])
  const js = await scripts(bundle.outputFiles[0].text)
  return template
    .replace('THREE_LICENSE', () => license.trimEnd())
    .replace('/* CSS */', () => css)
    .replace('/* JS */', () => js)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = new URL(
    process.argv.includes('--export') ? '../dist/viewer/' : './',
    import.meta.url,
  )
  const assets = process.argv.includes('--export') ? new Map() : undefined
  const html = await buildScene({ assets })
  await mkdir(dir, { recursive: true })
  for (const [name, { body }] of assets ?? []) await writeFile(new URL(name, dir), body)
  await writeFile(new URL('index.html', dir), html)
}
