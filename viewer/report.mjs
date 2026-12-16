import { execFile } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { build } from 'esbuild'
import sharp from 'sharp'
import { marked } from 'marked'
import { revision } from './snapshot.mjs'

const run = promisify(execFile)

async function read(path) {
  const result = await run('git', ['show', revision + ':concepts/river/' + path], {
    cwd: new URL('../', import.meta.url), encoding: 'buffer', maxBuffer: 8 * 1024 * 1024,
  })
  return result.stdout
}

// Shared allowlist for the HTTP server and the static export.
export const reportFiles = new Map([
  ['OVERNIGHT_PROMPT.md', 'text/markdown'],
  ['bridge.js', 'text/javascript'],
  ['report.js', 'text/javascript'],
  ['report.css', 'text/css'],
  ['night-reference.webp', 'image/webp'],
  ['sign-views.webp', 'image/webp'],
  ['sun-views.webp', 'image/webp'],
  ['trees-views.webp', 'image/webp'],
  ['river-views.webp', 'image/webp'],
  ['skyline-views.webp', 'image/webp'],
  ['sign.webp', 'image/webp'],
  ['bridge.webp', 'image/webp'],
  ['concrete_wall_007_diff.webp', 'image/webp'],
  ['concrete_wall_007_nor_gl.webp', 'image/webp'],
  ['rusty_metal_02_diff.webp', 'image/webp'],
  ['rusty_metal_02_nor_gl.webp', 'image/webp'],
  ['bridge-decks.webp', 'image/webp'],
  ['bridge-clamp.webp', 'image/webp'],
  ['bridge-rail.webp', 'image/webp'],
])
for (const family of ['archivo', 'public-sans', 'ibm-plex-mono']) {
  reportFiles.set(family + '-normal.woff2', 'font/woff2')
  reportFiles.set(family + '-italic.woff2', 'font/woff2')
  reportFiles.set(family + '-license.txt', 'text/plain')
}

// Resolve the inspector's river imports from the same immutable revision as
// the stills. Only bundle modules reachable from the two isolated objects.
export async function buildInspector() {
  const entry = fileURLToPath(new URL('./inspect.js', import.meta.url))
  const result = await build({
    entryPoints: [entry], bundle: true, write: false, minify: true, format: 'esm',
    plugins: [{
      name: 'report-models',
      setup(builder) {
        builder.onResolve({ filter: /^river\// }, args => ({
          path: args.path.slice('river/'.length), namespace: 'river',
        }))
        builder.onResolve({ filter: /^\.\//, namespace: 'river' }, args => ({
          path: args.path.slice(2), namespace: 'river',
        }))
        builder.onLoad({ filter: /.*/, namespace: 'river' }, async ({ path }) => {
          // The isolated span has no brick buildings. Reuse the concrete
          // URLs for those unused slots in the scene's shared material loader.
          if (/^assets\/(concrete_wall_007|red_brick_03|rusty_metal_02)_/.test(path)) {
            const texture = path.slice(7).replace('red_brick_03', 'concrete_wall_007').replace('.jpg', '.webp')
            return { contents: texture, loader: 'text' }
          }
          const source = await read(path)
          if (path === 'ironwork.js') {
            return { contents: source.toString().replace('return shape', "shape.name = 'scrollwork'; return shape"), resolveDir: dirname(entry) }
          }
          if (path.endsWith('.json')) return { contents: source, loader: 'json' }
          if (!path.endsWith('.js')) return { contents: source, loader: 'dataurl' }
          return { contents: source, resolveDir: dirname(entry) }
        })
      },
    }],
  })
  return result.outputFiles[0].contents
}

// Render the checked-in launch prompt only. The private reference library
// isn't part of the report, so its table cells are labels rather than links.
export async function reportPage() {
  const dir = new URL('./web/report/', import.meta.url)
  const [template, prompt] = await Promise.all(['index.html', 'OVERNIGHT_PROMPT.md'].map(
    file => readFile(new URL(file, dir), 'utf8')))
  const html = marked.parse(prompt)
    .replace(/<a href="references\/[^"]+">([^<]+)<\/a>/g, '$1')
  return template.replace('<!-- original-prompt -->', () => html)
}

// These experiments have no individual hash in the journal. Link the relevant
// scene without changing the viewer’s canonical decision for that revision.
const relatedRevision = {
  motion: '39c072b',
  packets: '0c35acb',
  'leaf-edges': '95e6cff',
  'folded-sprays': 'e1b80da',
  'separate-leaves': 'e1b80da',
  'sightline-detail': 'e1b80da',
  'leaf-pivots': 'e1b80da',
  'river-dark-strip': '57b0772',
  'sun-angle-river': '57b0772',
  'river-small-flecks': '57b0772',
  'drifting-groups': '57b0772',
  'frozen-flow': '57b0772',
  'day-lobe': '57b0772',
  'flow-fit': '57b0772',
  'interrupted-view': 'fbb171a',
  'recovery-layers': 'fbb171a',
  'recovery-sign': 'fbb171a',
  'bay-contrast': 'f28f1de',
  'directed-steel': 'f28f1de',
  'wind-on-steel': 'f28f1de',
  'steel-night-control': 'f28f1de',
}

// The journal is a fixed, versioned document. Extract only plain text and
// named captures. Nothing from the source is interpreted as markup by the app.
const plain = s => s.replace(/<[^>]+>/g, '').replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim()
export async function report() {
  const source = (await read('journal/index.html')).toString()
  const files = new Map()
  for (const light of ['afternoon', 'night']) {
    for (const version of ['before', 'matched']) {
      const name = version + '-river-' + light + '.webp'
      files.set(name, 'comparison/frames/' + name)
      files.set('mobile-' + name, files.get(name))
    }
  }
  const notes = []
  const decisions = {}
  for (const section of source.split('<section id=').slice(1)) {
    const chapter = section.match(/class="number">\d+ \/ (.*?)<\/span>/)[1]
    for (const [, id, article] of section.matchAll(/<article id="([\w-]+)">([\s\S]*?)<\/article>/g)) {
      const answers = Array.from(article.matchAll(/<dd>([\s\S]*?)<\/dd>/g), m => plain(m[1]))
      const frames = Array.from(article.matchAll(/<figure>([\s\S]*?)<\/figure>/g), ([, figure]) => {
        const file = figure.match(/src="frames\/([a-z0-9-]+\.webp)"/)[1]
        files.set('journal-' + file, 'journal/frames/' + file)
        return { file: 'journal-' + file, caption: plain(figure.match(/<figcaption>([\s\S]*?)<\/figcaption>/)[1]) }
      })
      if (answers.length !== 4) throw Error('Incomplete journal decision ' + id)
      const hash = article.match(/<code>([a-f0-9]{7})<\/code>/)?.[1]
      notes.push({
        id, chapter, title: plain(article.match(/<h3>(.*?)<\/h3>/s)[1]),
        time: article.match(/<time datetime="(.*?)"/)[1],
        hash, relatedHash: hash ? undefined : relatedRevision[id], answers, frames,
      })
      // The first entry links to any other decisions from the same commit.
      if (hash) decisions[hash] ??= id
    }
  }
  if (notes.length !== 90 || notes.flatMap(n => n.frames).length !== 213) throw Error('Incomplete report')
  return {
    files, decisions,
    async asset(name) {
      const bytes = await read(files.get(name))
      return name.startsWith('mobile-')
        ? sharp(bytes).resize(1280).webp({ quality: 82 }).toBuffer()
        : bytes
    },
    json: JSON.stringify(notes),
  }
}

export async function exportReport(output) {
  const data = await report()
  const dir = join(output, 'report')
  await mkdir(join(dir, 'frames'), { recursive: true })
  await writeFile(join(dir, 'index.html'), await reportPage())
  await writeFile(join(dir, 'inspect.js'), await buildInspector())
  await writeFile(join(dir, 'notes.json'), data.json)
  for (const name of data.files.keys()) await writeFile(join(dir, 'frames', name), await data.asset(name))
  return data.decisions
}
