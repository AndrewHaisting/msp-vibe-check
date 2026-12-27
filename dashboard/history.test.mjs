import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { archiveLog } from './history.mjs'

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'history-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const repo = join(root, 'repo')
  const shallow = join(root, 'shallow')
  git(root, 'init', '-q', '-b', 'main', repo)
  function commit(subject) {
    git(repo, '-c', 'user.name=Test', '-c', 'user.email=test@example.org',
      'commit', '--no-gpg-sign', '-q', '--allow-empty', '-m', subject)
    return git(repo, 'rev-parse', 'HEAD')
  }
  const baseCommit = commit('base')
  git(repo, 'switch', '-q', '-c', 'ride')
  const endCommit = commit('ride')
  commit('archive')
  git(repo, '-c', 'tag.gpgSign=false', 'tag', 'runs/006-ride')
  git(repo, 'switch', '-q', 'main')
  git(root, 'clone', '-q', '--no-tags', '--depth=1', pathToFileURL(repo).href, shallow)
  return { repo, shallow, info: { baseCommit, endCommit } }
}

test('read local commits without a remote and fetch the archive only for a shallow export', async t => {
  const { repo, shallow, info } = fixture(t)
  const local = await archiveLog(repo, '006-ride', info, { fetchMissing: true })
  assert.match(local, /^[a-f0-9]+\t[^\t]+\tride$/)
  assert.equal(await archiveLog(shallow, '006-ride', info), '')
  assert.equal(await archiveLog(shallow, '006-ride', info, { fetchMissing: true }), local)
  assert.equal(git(shallow, 'tag'), '')
})

test('missing tags and unreachable remotes warn and leave the commit list empty', async t => {
  const { shallow, info } = fixture(t)
  const warn = t.mock.method(console, 'warn', () => {})
  const read = id => archiveLog(shallow, id, info, { fetchMissing: true })
  assert.equal(await read('007-missing'), '')
  git(shallow, 'remote', 'set-url', 'origin', join(shallow, 'missing'))
  assert.equal(await read('006-ride'), '')
  assert.equal(warn.mock.callCount(), 2)
  assert.match(warn.mock.calls[0].arguments[0], /runs\/007-missing/)
  assert.match(warn.mock.calls[1].arguments[0], /runs\/006-ride/)
  await assert.rejects(archiveLog(shallow, 'invalid', { ...info, endCommit: 'bad' }), /Invalid commit range/)
})
