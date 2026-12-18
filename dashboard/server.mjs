// Read-only live view of journaled runs. Usage: npm run dashboard -- [run-id ...]
// With no ids the overview shows active runs found in worktrees. Named runs always
// appear, in the order given, including ended runs archived in this checkout.
import { execFile } from 'node:child_process'
import { createReadStream, existsSync, realpathSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { basename, dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { sample } from '../journal/telemetry.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, '..')
const port = Number(process.env.PORT || 4600)
const only = process.argv.slice(2)
const run = promisify(execFile)
// Optional locks off: never compete with an agent for its index.lock.
const git = async (cwd, ...args) =>
  (await run('git', ['--no-optional-locks', '-C', cwd, ...args], { maxBuffer: 8e6 })).stdout.trim()
const json = (path, fallback) => { try { return JSON.parse(readFileSync(path, 'utf8')) } catch { return fallback } }
const mtime = path => { try { return statSync(path).mtimeMs } catch { return 0 } }

const gitDirs = new Map()
const logs = new Map()
const counters = new Map()
const lastGood = new Map()
let viewers = { at: 0, map: new Map() }

async function worktrees() {
  const found = []
  for (const block of (await git(repo, 'worktree', 'list', '--porcelain')).split('\n\n')) {
    const path = block.match(/^worktree (.+)$/m)?.[1]
    const branch = block.match(/^branch refs\/heads\/runs\/(.+)$/m)?.[1]
    if (!path || !branch || !existsSync(join(path, 'runs', branch, 'inputs/prompt.md'))) continue
    if (only.length && !only.includes(branch)) continue
    found.push({ id: branch, path, dir: join(path, 'runs', branch) })
  }
  for (const id of only) {
    const dir = join(repo, 'runs', id)
    if (id !== basename(id) || found.some(r => r.id === id) || !json(join(dir, 'run.json'), null)?.endCommit) continue
    found.push({ id, path: repo, dir, archived: true })
  }
  return found.sort((a, b) => only.length ? only.indexOf(a.id) - only.indexOf(b.id)
    : b.id.localeCompare(a.id, undefined, { numeric: true }))
}

function sessionLog(thread) {
  if (!/^[a-f\d-]+$/i.test(thread ?? '')) return null
  if (logs.has(thread)) return logs.get(thread)
  const root = join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'sessions')
  try {
    const name = readdirSync(root, { recursive: true }).find(f => f.endsWith('-' + thread + '.jsonl'))
    if (name) logs.set(thread, join(root, name))
  } catch { /* no telemetry */ }
  return logs.get(thread) ?? null
}

// Only token counts leave the session log, through the journal's own reader.
function tokens(thread) {
  const log = sessionLog(thread)
  if (!log) return { counts: null, active: 0 }
  const active = mtime(log)
  const cached = counters.get(thread)
  if (cached?.active === active) return cached
  process.env.CODEX_THREAD_ID = thread
  const next = { counts: sample({ codex: true })?.counts ?? cached?.counts ?? null, active }
  counters.set(thread, next)
  return next
}

async function findViewers() {
  if (Date.now() - viewers.at < 30_000) return viewers.map
  const map = new Map()
  try {
    const listen = (await run('lsof', ['-nP', '-iTCP', '-sTCP:LISTEN', '-a', '-c', 'node', '-Fpn'])).stdout
    const ports = new Map()
    let pid
    for (const line of listen.split('\n')) {
      if (line[0] === 'p') pid = line.slice(1)
      const match = line.match(/^n127\.0\.0\.1:(\d+)$/)
      if (match) ports.set(pid, match[1])
    }
    if (ports.size) {
      const ids = [...ports.keys()].join(',')
      const [cwds, args] = await Promise.all([
        run('lsof', ['-a', '-p', ids, '-d', 'cwd', '-Fpn']), run('ps', ['-o', 'pid=,args=', '-p', ids])])
      const commands = new Map(args.stdout.trim().split('\n').map(l => l.trim().match(/^(\d+)\s+(.*)$/).slice(1)))
      for (const line of cwds.stdout.split('\n')) {
        if (line[0] === 'p') pid = line.slice(1)
        if (line[0] !== 'n' || !commands.get(pid)?.includes('viewer/server.mjs')) continue
        const cwd = line.slice(1)
        map.set(cwd, [...(map.get(cwd) ?? []), {
          url: 'http://127.0.0.1:' + ports.get(pid), preview: commands.get(pid).includes('--preview') }])
      }
    }
  } catch { /* viewer links are optional */ }
  viewers = { at: Date.now(), map }
  return map
}

// Send only the catalog entries this run cites. Finished runs carry their own copy.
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

// Use the instructions captured at start, even if the repository has since changed.
const inputs = ['prompt.md', 'project.md', 'agent-instructions.md', 'journal-instructions.md']
function inputPath(tree, file) {
  if (!tree || !inputs.includes(file)) return
  const path = join(tree.dir, 'inputs', file)
  if (existsSync(path) && realpathSync(path) === join(realpathSync(tree.path), 'runs', tree.id, 'inputs', file)) return path
}

async function describe({ id, path, dir, archived }, links) {
  const info = json(join(dir, 'run.json'), null)
  if (!gitDirs.has(path)) gitDirs.set(path, await git(path, 'rev-parse', '--absolute-git-dir'))
  const state = json(join(gitDirs.get(path), 'journal', id + '.json'), {})
  const decisions = json(join(dir, 'decisions.json'), lastGood.get(id)?.decisions ?? [])
  const research = json(join(dir, 'research.json'), lastGood.get(id)?.research ?? [])
  lastGood.set(id, { decisions, research })
  const thread = state.pending?.counters?.thread ?? state.initial?.thread
  const usage = tokens(thread)
  // This checkout has moved on since an archived run, so stop at its last commit.
  const base = archived ? info.baseCommit : info?.promptCommit
  const end = archived ? info.endCommit : 'HEAD'
  const [log, changed] = await Promise.all([
    base ? git(path, 'log', '--format=%h%x09%cI%x09%s', base + '..' + end) : '',
    archived ? '' : git(path, 'status', '--porcelain')])
  const followUps = json(join(dir, 'inputs/follow-ups.json'), [])
  const captioned = new Map(decisions.flatMap(d => d.frames ?? []).map(f => [f.file, f]))
  for (const f of state.pending?.frames ?? []) captioned.set(f.file, f)
  // Checkout resets file times, so date archived frames by the decision that used them.
  const usedAt = new Map(archived ? decisions.flatMap(d => (d.frames ?? []).map(f => [f.file, Date.parse(d.timestamp)])) : [])
  const frameTime = file => archived ? usedAt.get(file) ?? Date.parse(info.endedAt) : mtime(join(dir, 'frames', file))
  let frames = []
  try {
    frames = readdirSync(join(dir, 'frames')).filter(f => /\.(png|jpe?g|webp)$/i.test(f))
      .map(file => ({ file, at: frameTime(file), role: captioned.get(file)?.role,
        caption: captioned.get(file)?.caption })).sort((a, b) => b.at - a.at)
  } catch { /* no frames yet */ }
  const c = info?.usage?.inputTokens != null ? info.usage : usage.counts
  return {
    documents: inputs.filter(file => inputPath({ id, path, dir }, file)),
    id, title: id, pinned: only.length > 0, model: info?.model, startedAt: info?.startedAt,
    endedAt: info?.endedAt, active: usage.active || null,
    budget: followUps.findLast(f => f.tokenBudget)?.tokenBudget ?? info?.tokenBudget ?? null,
    tokens: c && { spent: c.inputTokens - c.cachedInputTokens + c.outputTokens,
      fresh: c.inputTokens - c.cachedInputTokens, cached: c.cachedInputTokens, output: c.outputTokens },
    now: state.pending && { title: state.pending.title, research: state.pending.research, startedAt: state.pending.startedAt },
    commits: log ? log.split('\n').map(l => { const [hash, at, subject] = l.split('\t'); return { hash, at, subject } }) : [],
    uncommitted: changed ? changed.split('\n').filter(l => !/ (runs|journal)\//.test(l)).length : 0,
    decisions, research, sources: citedSources(path, dir, [decisions, research]),
    frames, viewers: archived ? [] : links.get(path) ?? [],
  }
}

let cache = { at: 0, work: null }
function snapshot() {
  // Several open tabs share one read.
  if (Date.now() - cache.at > 3000) {
    cache = { at: Date.now(), work: (async () => {
      const [list, links] = await Promise.all([worktrees(), findViewers()])
      const runs = await Promise.all(list.map(w => describe(w, links).catch(e => ({ id: w.id, title: w.id, error: e.message }))))
      const components = Object.fromEntries(json(join(repo, 'journal/components.json'), []).map(c => [c.id, c.name]))
      return JSON.stringify({ runs, components })
    })() }
  }
  return cache.work
}

createServer(async (request, response) => {
  const send = (status, body, type = 'text/plain') => response.writeHead(status, {
    'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }).end(body)
  try {
    if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(request.headers.host) ||
        request.headers['sec-fetch-site'] === 'cross-site') return send(403, 'Local only')
    if (request.method !== 'GET') return send(405, 'GET only')
    const { pathname } = new URL(request.url, 'http://localhost')
    if (pathname === '/') return send(200, readFileSync(join(here, 'index.html')), 'text/html')
    if (pathname === '/dashboard.css') return send(200, readFileSync(join(here, 'dashboard.css')), 'text/css')
    if (['/dashboard.js', '/ui.js', '/journal.js'].includes(pathname)) {
      return send(200, readFileSync(join(here, pathname.slice(1))), 'text/javascript')
    }
    if (pathname === '/marked.js') return send(200, readFileSync(join(repo, 'node_modules/marked/lib/marked.esm.js')), 'text/javascript')
    const doc = pathname.match(/^\/input\/([^/]+)\/([^/]+)$/)
    if (doc) {
      const tree = (await worktrees()).find(w => w.id === decodeURIComponent(doc[1]))
      const path = inputPath(tree, doc[2])
      return path ? send(200, readFileSync(path), 'text/markdown') : send(404, 'Not found')
    }
    if (pathname === '/api') return send(200, await snapshot(), 'application/json')
    const frame = pathname.match(/^\/frame\/([^/]+)\/([^/]+)$/)
    if (frame) {
      const [id, file] = frame.slice(1).map(decodeURIComponent)
      const tree = (await worktrees()).find(w => w.id === id)
      const type = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp' }[extname(file).toLowerCase()]
      const path = tree && type && file === basename(file) && join(tree.dir, 'frames', file)
      if (!path || !existsSync(path)) return send(404, 'Not found')
      response.writeHead(200, { 'Content-Type': 'image/' + type, 'Cache-Control': 'max-age=3600' })
      return createReadStream(path).pipe(response)
    }
    send(404, 'Not found')
  } catch (error) { send(500, error.message) }
}).listen(port, '127.0.0.1', () => console.log('Run dashboard: http://localhost:' + port))
