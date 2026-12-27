import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { archiveLog, components, describe, inputPath, json } from './records.mjs'

const repo = realpathSync(fileURLToPath(new URL('../', import.meta.url)))
const dashboard = join(repo, 'dashboard')
const read = path => readFileSync(path, 'utf8')
export function exportArchive(output, saveHistory = false) {
  const runs = []

  mkdirSync(output, { recursive: true })
  for (const file of ['dashboard.css', 'dashboard.js', 'journal.js', 'open-pulls.js', 'summary.js', 'ui.js']) {
    copyFileSync(join(dashboard, file), join(output, file))
  }
  copyFileSync(join(repo, 'node_modules/marked/lib/marked.esm.js'), join(output, 'marked.js'))
  writeFileSync(join(output, 'index.html'), read(join(dashboard, 'index.html')).replace('<html ', '<html data-archive '))

  for (const entry of readdirSync(join(repo, 'runs'), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const id = entry.name
    const dir = join(repo, 'runs', id)
    const info = json(join(dir, 'run.json'), null)
    if (!info?.endCommit || !info.endedAt) continue
    const tree = { id, dir, path: repo, archived: true }
    const log = archiveLog(repo, info) ?? execFileSync('git', [
      'log', '--format=%h%x09%cI%x09%s', info.baseCommit + '..' + info.endCommit,
    ], { cwd: repo, encoding: 'utf8' }).trimEnd()
    if (saveHistory) {
      writeFileSync(join(dashboard, 'history', info.endCommit + '.tsv'), log + '\n')
    }
    const run = describe(tree, {
      info, log,
      decisions: JSON.parse(read(join(dir, 'decisions.json'))),
      research: JSON.parse(read(join(dir, 'research.json'))),
    })
    mkdirSync(join(output, 'input', id), { recursive: true })
    mkdirSync(join(output, 'frame', id), { recursive: true })
    for (const file of run.documents) {
      copyFileSync(inputPath(tree, file), join(output, 'input', id, file))
    }
    for (const { file } of run.frames) {
      const source = join(dir, 'frames', file)
      if (realpathSync(source) !== source) throw new Error('Unexpected frame path ' + source)
      copyFileSync(source, join(output, 'frame', id, file))
    }
    runs.push(run)
  }
  runs.sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt))
  writeFileSync(join(output, 'runs.json'), JSON.stringify({ runs, components: components(repo) }))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const output = join(repo, 'dist/viewer/runs')
  rmSync(output, { recursive: true, force: true })
  exportArchive(output, process.argv.includes('--save-history'))
}
