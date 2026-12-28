import { entryTiles } from './engine/entry.mjs'
import { packBuildings } from './engine/pack-buildings.mjs'
import { compressSurvey } from './river/fans.js'
import { existsSync } from 'node:fs'
import { fork } from 'node:child_process'
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const viewer = new URL('../viewer/', import.meta.url)

export function compileCity(write) {
  return new Promise((resolve, reject) => {
    const compiler = fork(new URL('./engine/export.mjs', import.meta.url), [], { serialization: 'advanced', execArgv: [] })
    let result
    compiler.on('message', packet => {
      if (packet.key) write(packet.key, packet.body)
      else result = packet
    })
    compiler.once('error', reject)
    compiler.once('exit', code => {
      if (code || !result) reject(Error('Scenery compilation failed'))
      else resolve(result)
    })
  })
}

function textureStream(assets, catalog) {
  const images = new Map()
  let geography
  function assetName(id, body) {
    const hash = createHash('sha256').update(body).digest('hex').slice(0, 16)
    return hash + '-' + id
  }
  function asset(id, body, type) {
    const name = assetName(id, body)
    assets.set(name, { body, type })
    return './' + name
  }
  const plugin = {
    name: 'river-assets',
    setup(builder) {
      builder.onLoad({ filter: /river\/terrain\.json$/ }, async ({ path }) => {
        const data = JSON.parse(await readFile(path, 'utf8'))
        return { loader: 'json', contents: JSON.stringify(compressSurvey(data)) }
      })
      builder.onLoad({ filter: /engine\/catalog\.js$/ }, async () => {
        const embedded = {}
        function receive(name, body) {
          if (assets) assets.set(name, { body, type: 'application/octet-stream' })
          else embedded['./' + name] = body.toString('base64')
        }
        const { sites, tiles, programs, finishes, distant = [] } = catalog ?? await compileCity(receive)
        if (catalog) for (const [name, body] of catalog.packets) receive(name, body)
        const first = entryTiles(tiles, sites, url => assets ? assets.get(url.slice(2)).body : Buffer.from(embedded[url], 'base64'), !assets)
        const opening = assets && first && assetName('opening.bin', first)
        if (opening) receive(opening, first)
        geography = JSON.stringify(packBuildings(tiles)).replaceAll('<', '\\u003c')
        return { resolveDir: fileURLToPath(new URL('./engine/', import.meta.url)),
          contents: "import { expandBuildings } from './unpack-buildings.js'\nexport const sites=" + JSON.stringify(sites) +
          ', tiles=[]' +
          ', survey=new Promise(resolve=>riverImages.set("survey",resolve)).then(rows=>{ for (const tile of expandBuildings(...rows)) tiles.push(tile) })' +
          ', distant=' + JSON.stringify(distant) + ', programs=' + JSON.stringify(programs) + ', finishes=' + JSON.stringify(finishes) +
          ', opening=' + JSON.stringify(opening ? './' + opening : assets ? null : first ?? null) + ', embedded=' + JSON.stringify(embedded) }
      })
      builder.onLoad({ filter: /\.(jpg|webp|avif)$/ }, async ({ path }) => {
        const id = basename(path)
        if (!/^[\w.-]+$/.test(id) || images.has(id)) throw new Error('Invalid or duplicate asset ' + id)
        if (assets && /^(sky\.(jpg|avif)|(earth|night|clouds|meridian|lamps)\.avif)$/.test(id)) {
          const body = await readFile(path)
          const url = asset(id, body, id === 'sky.jpg' ? 'image/jpeg' : 'image/avif')
          return { loader: 'js', contents: `export default "${url}"` }
        }
        const image = 'new Promise(resolve=>riverImages.set("' + id + '",resolve))'
        if (assets && id.endsWith('.webp')) {
          const data = await readFile(path)
          const mip = new URL('assets/opening/' + assetName(id, data), import.meta.url)
          if (existsSync(mip)) {
            const detail = { url: asset(id, data, 'image/webp'), bytes: data.length }
            images.set(id, mip)
            return { loader: 'js', contents: 'export default Object.assign(' + image + ',{detail:' + JSON.stringify(detail) + '})' }
          }
        }
        images.set(id, path)
        return { loader: 'js', contents: 'export default ' + image }
      })
    },
  }
  async function scripts(code) {
    const order = [...images.keys()].sort()
    const priority = (id) => {
      if (id === 'skylight.avif') return -1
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
    packets.splice(1, 0, 'riverImages.get("survey")(' + geography + ');riverImages.delete("survey")')
    return ['const riverImages = new Map();' + code, ...packets].join('</script><script>')
  }
  return { plugin, scripts }
}

export async function buildScene({ journal = false, assets, catalog, development = false } = {}) {
  const { plugin, scripts } = textureStream(assets, catalog)
  const [template, css, license, bundle] = await Promise.all([
    readFile(new URL('index.html', viewer), 'utf8'),
    readFile(new URL('viewer.css', viewer), 'utf8'),
    readFile(new URL('../LICENSE', import.meta.resolve('three')), 'utf8'),
    build({
      absWorkingDir: fileURLToPath(viewer),
      entryPoints: ['main.js'],
      bundle: true,
      define: {
        JOURNAL_CAPTURE: JSON.stringify(journal),
        DISTRICT_RELOAD: JSON.stringify(development),
        BENCH_MIB: JSON.stringify(journal && catalog?.limits?.mib || 0),
      },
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
