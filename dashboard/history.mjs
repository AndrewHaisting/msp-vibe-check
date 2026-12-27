import { execFile } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)

async function git(cwd, ...args) {
  const { stdout } = await run('git', args, {
    cwd, timeout: 30000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  })
  return stdout.trimEnd()
}

async function readLog(repo, { baseCommit, endCommit }) {
  await git(repo, 'merge-base', '--is-ancestor', baseCommit, endCommit)
  return git(repo, 'log', '--format=%h%x09%cI%x09%s', baseCommit + '..' + endCommit)
}

export async function archiveLog(repo, id, info, { fetchMissing = false } = {}) {
  if (![info.baseCommit, info.endCommit].every(hash => /^[a-f0-9]{40}$/.test(hash))) {
    throw new Error(`Invalid commit range for ${id}`)
  }
  try {
    return await readLog(repo, info)
  } catch {
    if (!fetchMissing) return ''
  }

  const tag = 'runs/' + id
  let scratch
  try {
    const origin = await git(repo, 'remote', 'get-url', 'origin')
    scratch = await mkdtemp(join(tmpdir(), 'journal-history-'))
    await git(scratch, 'init', '--bare')
    await git(scratch, 'remote', 'add', 'origin', origin)
    await git(scratch, 'fetch', '--no-tags', '--filter=tree:0', 'origin', 'refs/tags/' + tag)
    return await readLog(scratch, info)
  } catch {
    console.warn(`Warning: Cannot read history for ${id} from tag ${tag}. Publishing without a commit list.`)
    return ''
  } finally {
    if (scratch) await rm(scratch, { recursive: true, force: true })
  }
}
