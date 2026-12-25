import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const viewer = new URL('../viewer/', import.meta.url)

// Keep the export self-contained. Execute geometry construction as soon
// as the code and survey tables arrive, ahead of the heavier photographs.
function textureStream() {
  const images = new Map()
  const plugin = {
    name: 'river-textures',
    setup(builder) {
      builder.onLoad({ filter: /\.(jpg|webp|avif)$/ }, ({ path }) => {
        const id = basename(path)
        if (!/^[\w.-]+$/.test(id) || images.has(id)) throw new Error('Invalid or duplicate asset ' + id)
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
    // Start decoding the sky early. Its CPU environment probes can also
    // overlap the network transfer of the remaining textures.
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

export async function buildScene() {
  const { plugin, scripts } = textureStream()
  const [template, css, license, bundle] = await Promise.all([
    readFile(new URL('index.html', viewer), 'utf8'),
    readFile(new URL('viewer.css', viewer), 'utf8'),
    readFile(new URL('../LICENSE', import.meta.resolve('three')), 'utf8'),
    build({
      absWorkingDir: fileURLToPath(viewer),
      entryPoints: ['main.js'],
      bundle: true,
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
    process.argv.includes('--export') ? '../dist/public/astra-overnighter/' : './',
    import.meta.url,
  )
  const html = await buildScene()
  await mkdir(dir, { recursive: true })
  await writeFile(new URL('index.html', dir), html)
}
