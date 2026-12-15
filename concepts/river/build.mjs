import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const dir = new URL('.', import.meta.url)
const read = name => readFile(new URL(name, dir), 'utf8')
const [template, css, license, bundle] = await Promise.all([
  read('template.html'),
  read('controls.css'),
  readFile(new URL('../LICENSE', import.meta.resolve('three')), 'utf8'),
  build({
    absWorkingDir: fileURLToPath(dir),
    entryPoints: ['main.js'],
    bundle: true,
    minify: true,
    write: false,
    loader: { '.jpg': 'dataurl', '.webp': 'dataurl', '.avif': 'dataurl' },
  }),
])

// Opening a local file can grant the browser access to the HTML alone.
// Use replacements by callback so dollar sequences inside shader or JS stay literal.
const html = template
  .replace('/* THREE_LICENSE */', () => license.trimEnd())
  .replace('/* CONTROLS_CSS */', () => css)
  .replace('/* RIVER_JS */', () => bundle.outputFiles[0].text)
await writeFile(new URL('index.html', dir), html)
