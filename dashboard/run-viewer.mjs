import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)
const builds = new Map()

async function buildCommit(worktree, commit, fallbackModules) {
  const checkout = await mkdtemp(join(tmpdir(), 'run-viewer-'))
  try {
    const archive = join(checkout, 'source.tar')
    const source = join(checkout, 'source')
    await mkdir(source)
    await run('git', ['-C', worktree, 'archive', '--output', archive, commit, 'package.json', 'scene', 'viewer'])
    await run('tar', ['-xf', archive, '-C', source])
    const modules = join(worktree, 'node_modules')
    await symlink(existsSync(modules) ? modules : fallbackModules, join(source, 'node_modules'))
    await run(process.execPath, ['scene/build.mjs'], { cwd: source })
    return await readFile(join(source, 'scene/index.html'))
  } finally {
    await rm(checkout, { recursive: true, force: true })
  }
}

export async function viewerAtLastCommit(worktree, fallbackModules) {
  const { stdout } = await run('git', ['--no-optional-locks', '-C', worktree, 'rev-parse', 'HEAD'])
  const commit = stdout.trim()
  const cached = builds.get(worktree)
  if (cached?.commit === commit) return cached.html
  const html = buildCommit(worktree, commit, fallbackModules)
  builds.set(worktree, { commit, html })
  html.catch(() => { if (builds.get(worktree)?.html === html) builds.delete(worktree) })
  return html
}
