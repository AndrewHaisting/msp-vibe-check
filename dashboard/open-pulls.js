import { citedSources, imageFile, inputs, tokenBudget, tokenTotals } from './summary.js'

const repository = 'AndrewHaisting/msp-vibe-check'
const api = `https://api.github.com/repos/${repository}`
const raw = `https://raw.githubusercontent.com/${repository}`
const commitsPerPage = 100
const maxCommitPages = 5

async function getJson(request, url) {
  const response = await request(url, { signal: AbortSignal.timeout(12000) })
  if (!response.ok) throw new Error(`GitHub returned ${response.status} for ${url}`)
  return response.json()
}

async function commitsBetween(request, base, head) {
  const found = []
  for (let page = 1; page <= maxCommitPages; page++) {
    const batch = await getJson(request, `${api}/commits?sha=${head}&per_page=${commitsPerPage}&page=${page}`)
    const end = batch.findIndex(commit => commit.sha === base)
    found.push(...(end < 0 ? batch : batch.slice(0, end)))
    if (end >= 0) {
      return found.map(({ sha, commit }) =>
        ({ hash: sha.slice(0, 7), at: commit.committer.date, subject: commit.message.split('\n')[0] }))
    }
    if (batch.length < commitsPerPage) break
  }
  throw new Error(`Commit ${base} is not in the history of ${head}`)
}

async function loadRun(request, id, { number, draft, html_url: url, head }) {
  const folder = `${raw}/${head.sha}/runs/${id}`
  const info = await getJson(request, `${folder}/run.json`)
  if (!info.endedAt) throw new Error(`Run ${id} has not ended`)
  const [decisions, research, sources, followUps, commits] = await Promise.all([
    ...['decisions', 'research', 'sources', 'inputs/follow-ups'].map(name => getJson(request, `${folder}/${name}.json`)),
    commitsBetween(request, info.baseCommit, info.endCommit),
  ])
  const frames = decisions.flatMap(({ frames = [], timestamp }) => frames
    .filter(({ file }) => imageFile.test(file))
    .map(({ file, role, caption }) => ({ file, role, caption, at: Date.parse(timestamp),
      url: `${folder}/frames/${encodeURIComponent(file)}` })))
  return {
    id, title: id, active: null, viewers: [], uncommitted: 0,
    pull: { number, draft, url }, documentBase: `${folder}/inputs`,
    documents: inputs.filter(file => file !== 'schema.json' || info.schemaVersion >= 3),
    schemaVersion: info.schemaVersion, model: info.model, startedAt: info.startedAt, endedAt: info.endedAt,
    budget: tokenBudget(info, followUps),
    tokens: info.usage?.inputTokens != null ? tokenTotals(info.usage) : null,
    commits, decisions, research, sources: citedSources(sources, [decisions, research]),
    frames: frames.sort((a, b) => b.at - a.at),
  }
}

export async function fetchRunsInReview(archived, request = (...args) => fetch(...args)) {
  const pulls = await getJson(request, `${api}/pulls?state=open&per_page=100`)
  const journals = pulls.filter(pull => pull.head.repo?.full_name === repository)
    .map(pull => ({ pull, id: pull.head.ref.match(/^journal\/([a-z0-9]+(?:-[a-z0-9]+)*)$/)?.[1] }))
    .filter(({ id }) => id && !archived.has(id))
  const results = await Promise.allSettled(journals.map(({ id, pull }) => loadRun(request, id, pull)))
  return {
    runs: results.filter(r => r.status === 'fulfilled').map(r => r.value)
      .sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt)),
    failed: journals.filter((_, index) => results[index].status === 'rejected').map(({ id }) => id),
  }
}
