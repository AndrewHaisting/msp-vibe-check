import { execFile } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { marked } from 'marked'

const run = promisify(execFile)
// Keep the published notes and comparison captures together at the end of the run.
const revision = '5bc9c073dcd49e8a5df677b2382a4e7b9350cc07'
async function read(path) {
  const result = await run('git', ['show', revision + ':concepts/river/' + path], {
    cwd: new URL('../', import.meta.url), encoding: 'buffer', maxBuffer: 8 * 1024 * 1024,
  })
  return result.stdout
}

// Render the checked-in launch prompt only. The private reference library
// isn't part of the report, so its table cells are labels rather than links.
export async function reportPage() {
  const dir = new URL('./web/report/', import.meta.url)
  const [template, prompt] = await Promise.all(['index.html', 'OVERNIGHT-v2.md'].map(
    file => readFile(new URL(file, dir), 'utf8')))
  const html = marked.parse(prompt)
    .replace(/<a href="references\/[^"]+">([^<]+)<\/a>/g, '$1')
  return template.replace('<!-- original-prompt -->', () => html)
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
    }
  }
  const notes = []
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
      notes.push({
        id, chapter, title: plain(article.match(/<h3>(.*?)<\/h3>/s)[1]),
        time: article.match(/<time datetime="(.*?)"/)[1],
        hash: article.match(/<code>([a-f0-9]{7})<\/code>/)?.[1], answers, frames,
      })
    }
  }
  if (notes.length !== 90 || notes.flatMap(n => n.frames).length !== 213) throw Error('Incomplete report')
  return {
    files,
    asset: name => read(files.get(name)),
    json: JSON.stringify(notes),
  }
}

export async function exportReport(output) {
  const data = await report()
  const dir = join(output, 'report')
  await mkdir(join(dir, 'frames'), { recursive: true })
  await writeFile(join(dir, 'index.html'), await reportPage())
  await writeFile(join(dir, 'notes.json'), data.json)
  for (const name of data.files.keys()) await writeFile(join(dir, 'frames', name), await data.asset(name))
}
