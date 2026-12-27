import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { viewerAtLastCommit } from './run-viewer.mjs'
import { card } from './ui.js'

const buildScript = text => `import { writeFileSync } from 'node:fs'
writeFileSync(new URL('index.html', import.meta.url), ${JSON.stringify(text)})`

test('the run viewer shows the last commit and ignores uncommitted edits', async t => {
  const repo = mkdtempSync(join(tmpdir(), 'run-viewer-test-'))
  t.after(() => rmSync(repo, { recursive: true, force: true }))
  const git = (...args) => execFileSync('git', ['-C', repo, '-c', 'user.name=Test', '-c', 'user.email=test@example.com',
    '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args])
  const write = text => writeFileSync(join(repo, 'scene/build.mjs'), buildScript(text))
  const view = async () => String(await viewerAtLastCommit(repo, join(repo, 'node_modules')))
  const commit = message => { git('add', '.'); git('commit', '-qm', message) }

  for (const folder of ['scene', 'viewer', 'node_modules']) mkdirSync(join(repo, folder))
  writeFileSync(join(repo, 'package.json'), '{"type":"module"}')
  writeFileSync(join(repo, 'viewer/index.html'), '')
  git('init', '-q')
  write('first')
  commit('first')
  write('unfinished')
  assert.equal(await view(), 'first')
  write('second')
  commit('second')
  assert.equal(await view(), 'second')
})

test('only live runs link to their viewer', () => {
  const run = { id: '006-river-ride', commits: [], decisions: [], research: [], startedAt: '2026-12-27T06:25:32Z' }
  assert.match(card(run), /href="\.\/viewer\/006-river-ride"/)
  assert.doesNotMatch(card({ ...run, endedAt: '2026-12-27T14:00:00Z' }), /\/viewer\//)
})
