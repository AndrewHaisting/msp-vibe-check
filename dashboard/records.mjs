import { existsSync, realpathSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

export const json = (path, fallback) => { try { return JSON.parse(readFileSync(path, 'utf8')) } catch { return fallback } }
const mtime = path => { try { return statSync(path).mtimeMs } catch { return 0 } }

function citedSources(path, dir, entries) {
  const cited = new Set()
  JSON.stringify(entries, (key, value) => {
    if (key === 'cite') cited.add(String(value).split('#')[0])
    if (key === 'sourcesConsulted') value.forEach(id => cited.add(id))
    return value
  })
  const catalog = [...json(join(path, 'journal/sources.json'), []), ...json(join(dir, 'sources.json'), [])]
  return Object.fromEntries(catalog.filter(s => cited.has(s.id)).map(s => [s.id, s]))
}

const inputs = ['prompt.md', 'project.md', 'agent-instructions.md', 'journal-instructions.md', 'schema.json']
export function inputPath(tree, file) {
  if (!tree || !inputs.includes(file)) return
  const path = join(tree.dir, 'inputs', file)
  if (existsSync(path) && realpathSync(path) === join(realpathSync(tree.path), 'runs', tree.id, 'inputs', file)) return path
}

export function runForBranch(path, branch) {
  const parts = branch.split('-')
  for (let length = parts.length; length > 0; length--) {
    const id = parts.slice(0, length).join('-')
    if (existsSync(join(path, 'runs', id, 'inputs/prompt.md'))) return id
  }
}

export function describe({ id, path, dir, archived }, { info, decisions, research, log, pinned, state = {}, usage = {}, changed = '', viewers = [] }) {
  const followUps = json(join(dir, 'inputs/follow-ups.json'), [])
  const captioned = new Map(decisions.flatMap(d => d.frames ?? []).map(f => [f.file, f]))
  for (const f of state.pending?.frames ?? []) captioned.set(f.file, f)
  const usedAt = new Map(archived ? decisions.flatMap(d => (d.frames ?? []).map(f => [f.file, Date.parse(d.timestamp)])) : [])
  const frameTime = file => archived ? usedAt.get(file) ?? Date.parse(info.endedAt) : mtime(join(dir, 'frames', file))
  let frames = []
  try {
    frames = readdirSync(join(dir, 'frames')).filter(f => /\.(png|jpe?g|webp)$/i.test(f))
      .map(file => ({ file, at: frameTime(file), role: captioned.get(file)?.role,
        caption: captioned.get(file)?.caption })).sort((a, b) => b.at - a.at)
  } catch (error) { if (error.code !== 'ENOENT') throw error }
  const c = info?.usage?.inputTokens != null ? info.usage : usage.counts
  return {
    schemaVersion: info?.schemaVersion,
    documents: inputs.filter(file => inputPath({ id, path, dir }, file)),
    id, title: id, pinned, model: info?.model, startedAt: info?.startedAt,
    endedAt: info?.endedAt, active: usage.active || null,
    budget: followUps.findLast(f => f.tokenBudget)?.tokenBudget ?? info?.tokenBudget ?? null,
    tokens: c && { spent: c.inputTokens - c.cachedInputTokens + c.outputTokens,
      fresh: c.inputTokens - c.cachedInputTokens, cached: c.cachedInputTokens, output: c.outputTokens },
    now: state.pending && { title: state.pending.title, research: state.pending.research, startedAt: state.pending.startedAt },
    commits: log ? log.split('\n').map(l => { const [hash, at, subject] = l.split('\t'); return { hash, at, subject } }) : [],
    uncommitted: changed ? changed.split('\n').filter(l => !/ (runs|journal)\//.test(l)).length : 0,
    decisions, research, sources: citedSources(path, dir, [decisions, research]),
    frames, viewers,
  }
}

export function components(repo) {
  return Object.fromEntries(json(join(repo, 'journal/components.json'), []).map(c => [c.id, c.name]))
}

export function archiveLog(repo, info) {
  const file = join(repo, 'dashboard/history', info.endCommit + '.tsv')
  return existsSync(file) ? readFileSync(file, 'utf8').trimEnd() : null
}
