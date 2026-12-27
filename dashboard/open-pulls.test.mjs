import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchRunsInReview } from './open-pulls.js'
import { card } from './ui.js'

const repository = 'AndrewHaisting/msp-vibe-check'
const api = `https://api.github.com/repos/${repository}`
const raw = `https://raw.githubusercontent.com/${repository}`
const sha = letter => letter.repeat(40)
const pull = (number, ref, head, owner = repository) => ({
  number, draft: true, html_url: `https://github.com/${repository}/pull/${number}`,
  head: { ref, sha: head, repo: { full_name: owner } },
})
const commit = (head, subject) =>
  ({ sha: head, commit: { message: subject + '\n\nbody', committer: { date: '2026-12-27T10:00:00Z' } } })
const journal = (id, head, info) => {
  const folder = `${raw}/${sha(head)}/runs/${id}`
  return {
    [`${folder}/run.json`]: { schemaVersion: 3, model: 'fixture', startedAt: '2026-12-27T09:00:00Z',
      baseCommit: sha('0'), endCommit: sha('e'), endedAt: '2026-12-27T11:00:00Z', usage: null, ...info },
    [`${folder}/decisions.json`]: [{ id: 'trees', title: 'Trees', timestamp: '2026-12-27T10:00:00Z',
      frames: [{ file: 'after.png', role: 'after', caption: 'Trees' }] }],
    [`${folder}/research.json`]: [], [`${folder}/sources.json`]: [], [`${folder}/inputs/follow-ups.json`]: [],
  }
}
const history = (head, commits) => ({ [`${api}/commits?sha=${sha(head)}&per_page=100&page=1`]: commits })

function fakeGitHub(responses) {
  const requested = []
  return { requested, request: async url => {
    requested.push(url)
    return responses[url] ? Response.json(responses[url]) : new Response('', { status: 404 })
  } }
}

test('a finished run in an open journal PR shows its record and links the PR', async () => {
  const { request, requested } = fakeGitHub({
    [`${api}/pulls?state=open&per_page=100`]: [
      pull(21, 'journal/007-new', sha('a')), pull(20, 'runs/007-new', sha('b')),
      pull(22, 'journal/001-old', sha('c')), pull(23, 'journal/009-fork', sha('d'), 'someone/fork'),
    ],
    ...journal('007-new', 'a'),
    ...history('e', [commit(sha('e'), 'feat: trees'), commit(sha('0'), 'base')]),
  })
  const { runs, failed } = await fetchRunsInReview(new Set(['001-old']), request)
  assert.deepEqual(failed, [])
  assert.deepEqual(runs.map(run => run.id), ['007-new'])
  assert.deepEqual(runs[0].commits.map(c => c.subject), ['feat: trees'])
  assert.equal(runs[0].frames[0].url, `${raw}/${sha('a')}/runs/007-new/frames/after.png`)
  assert.match(card(runs[0]), /In PR[\s\S]+pull\/21[\s\S]+>#21 · Draft/)
  assert.ok(requested.every(url => !/001-old|009-fork/.test(url)))
})

test('unfinished runs and unrelated histories are reported instead of shown', async () => {
  const { request } = fakeGitHub({
    [`${api}/pulls?state=open&per_page=100`]: [
      pull(21, 'journal/007-open', sha('a')), pull(22, 'journal/008-lost', sha('b')),
    ],
    ...journal('007-open', 'a', { endedAt: undefined }),
    ...journal('008-lost', 'b', { endCommit: sha('f') }),
    ...history('f', [commit(sha('f'), 'unrelated')]),
  })
  assert.deepEqual(await fetchRunsInReview(new Set(), request), { runs: [], failed: ['007-open', '008-lost'] })
})
