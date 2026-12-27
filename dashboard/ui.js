const paths = {
  file: '<path d="M14 2H5v20h14V7l-5-5Zm0 0v6h5M8 12h8m-8 4h6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  tokens: '<path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
  pulse: '<path d="M2 12h5l3-9 4 18 3-9h5"/>',
  decision: '<path d="m12 2 10 10-10 10L2 12Z"/><path d="M9 15v-3a2 2 0 0 1 2-2h5m-3-3 3 3-3 3"/>',
  study: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  commit: '<circle cx="12" cy="12" r="5"/><path d="M2 12h5m10 0h5"/>',
  open: '<path d="M14 3h7v7m0-7L10 14M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20.8 14.5A9 9 0 0 1 9.5 3.2a9 9 0 1 0 11.3 11.3Z"/>',
  right: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  journal: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18m3-13h6m-6 4h4"/>',
  frame: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m4 18 5-5 3 3 4-5 5 6"/>',
}
export const icon = name => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${paths[name]}</svg>`
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const words = s => s.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase())
export const quantity = n => n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 })
export const clock = t => t ? new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Time unknown'
export const frameUrl = (id, f) => f.url ?? `./frame/${encodeURIComponent(id)}/${encodeURIComponent(f.file)}${f.at ? '?v=' + Math.round(f.at) : ''}`
export const galleryAttrs = (run, frame) => `aria-haspopup="dialog" data-run="${esc(run.id)}" data-file="${esc(frame.file)}"`
export const route = (...parts) => '#/runs/' + parts.map(encodeURIComponent).join('/')

export function duration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60), h = Math.floor(m / 60)
  if (h) return `${h}h ${m % 60}m`
  return m ? `${m}m ${s % 60}s` : `${s}s`
}

export const runName = r => r.id
export const pullLink = ({ pull }) => pull
  ? `<span>In PR</span> <a href="${esc(pull.url)}" target="_blank" rel="noreferrer">#${pull.number}${pull.draft ? ' · Draft' : ''}</a>` : ''

function elapsed(start) {
  return `<span class="elapsed" data-start="${Date.parse(start)}"></span>`
}

export function updateClocks(scope) {
  const now = Date.now()
  for (const el of scope.querySelectorAll('[data-ago]')) {
    const minutes = Math.floor((now - Number(el.dataset.ago)) / 60000)
    el.textContent = minutes < 1 ? 'Just now' : minutes < 60 ? `${minutes}m ago`
      : minutes < 1440 ? `${Math.floor(minutes / 60)}h ago` : `${Math.floor(minutes / 1440)}d ago`
  }
  for (const el of scope.querySelectorAll('[data-start]')) {
    const ms = now - Number(el.dataset.start)
    const value = duration(ms)
    if (el.textContent !== value) el.textContent = value
  }
}

const counters = [
  ['Commits', 'commits', 'commit'], ['Decisions', 'decisions', 'decision'],
  ['Studies', 'research', 'study'],
]

function counter(r, [label, prop, kind]) {
  return `<div class="counter" data-metric="${prop}"><strong>${icon(kind)}${r[prop].length}</strong><span>${label}</span></div>`
}

function activity(r) {
  if (r.endedAt) return `<div class="task-label">Ended <time data-ago="${Date.parse(r.endedAt)}" title="${esc(new Date(r.endedAt).toLocaleString())}"></time></div>`
  if (!r.now) {
    const status = r.startedAt ? 'Between experiments' : 'Waiting to start'
    return `<div class="task-label">${status}</div>`
  }
  const kind = r.now.research ? 'study' : 'decision'
  return `<div class="next">
    <div class="task-label">
      ${icon(kind)}<span>Up next · ${words(kind)}</span>
      ${r.now.startedAt ? elapsed(r.now.startedAt) : ''}
    </div>
    <div class="next-title">${esc(r.now.title)}</div>
  </div>`
}

export function sourceFor(run, cite) {
  const [id, loc] = cite.split('#')
  const source = run.sources?.[id], locator = source?.locators?.[loc]
  const url = [locator?.url, source?.url].find(value => /^https?:\/\//i.test(value))
  const title = source ? source.title + (locator ? ', ' + locator.label : '') : cite
  return { id, title, url }
}

function studySources({ run, d }) {
  const refs = (d.findings ?? []).flatMap(f => (f.citations ?? []).map(c => c.cite))
  const sources = new Map()
  const urls = new Set()
  for (const ref of [...refs, ...(d.sourcesConsulted ?? [])]) {
    if (!ref) continue
    const { id, url, title } = sourceFor(run, ref)
    if (!url || sources.has(id) || urls.has(url)) continue
    urls.add(url)
    sources.set(id, `<li>${esc(run.sources[id].title || title)}</li>`)
    if (sources.size === 3) break
  }
  return sources.size ? `<div class="study-sources">
    <h3>Sources</h3>
    <ul>${[...sources.values()].join('')}</ul>
  </div>` : ''
}

function decisionFrame({ run, d, at }) {
  // Match the journal to files still on disk. Prefer the latest result over trials.
  const refs = new Map((d.frames ?? []).map(f => [f.file, f]))
  const own = run.frames.filter(f => refs.has(f.file))
  const role = f => refs.get(f.file)?.role ?? f.role
  const frame = own.find(f => role(f) === 'after') ?? own.find(f => role(f) === 'trial')
    ?? own[0] ?? run.frames.find(f => f.at <= Date.parse(at) && f.role === 'after')
    ?? run.frames.find(f => f.at <= Date.parse(at))
  if (!frame) return ''
  const label = !refs.has(frame.file) ? 'Earlier frame' : words(role(frame) || 'Frame')
  const caption = refs.get(frame.file)?.caption || frame.caption || frame.file
  return `<div class="result-frame">
    <img loading="lazy" src="${frameUrl(run.id, frame)}" alt="${esc(caption)}">
    ${label === 'After' ? '' : `<span>${esc(label)}</span>`}
  </div>`
}

// Standard, short-context GPT-6.3 Astra USD per million tokens (https://developers.openai.com/api/docs/pricing).
// Journal totals span requests, so individual context lengths are unknown.
const astra = { input: 8, cached: 0.40, output: 40 }

function spend({ fresh, cached, output }, showTokens = true) {
  const tokens = fresh + output
  const cost = (fresh * astra.input + cached * astra.cached + output * astra.output) / 1e6
  const dollars = cost > 0 && cost < 0.01 ? '&lt;$0.01' : `$${cost.toFixed(2)}`
  const breakdown = `${fresh.toLocaleString()} fresh input + ${output.toLocaleString()} output tokens. ` +
    `GPT-6.3 Astra estimate also includes ${cached.toLocaleString()} cached input tokens.`
  const count = ` · ${quantity(tokens)} ${icon('tokens')}<span class="sr-only">${tokens === 1 ? 'token' : 'tokens'}</span>`
  return `<span title="${esc(breakdown)}">${dollars}${showTokens ? count : ''}</span>`
}

function recordCost(usage) {
  if (!usage) return '<span>Usage unavailable</span>'
  const { inputTokens, cachedInputTokens: cached, outputTokens: output } = usage
  return spend({ fresh: inputTokens - cached, cached, output })
}

// Without a budget, the usage row below the headline already shows the token count.
export const runSpend = r => r.tokens ? spend(r.tokens, r.budget > 0) : ''

function finished(entry) {
  if (!entry) return ''
  const { run, kind, id, at, title, d } = entry
  const label = kind === 'study' ? 'Research' : words(kind)
  const hash = kind === 'decision' && d.commits?.at(-1)
  const commit = hash ? `<code title="${esc(hash)}">(${esc(hash.slice(0, 7))})</code>` : ''
  const time = at ? `<time data-ago="${Date.parse(at)}" title="${esc(new Date(at).toLocaleString())}"></time>` : ''
  const preview = kind === 'decision' ? decisionFrame(entry) : kind === 'study' ? studySources(entry) : ''
  return `<div class="result ${kind}">
    <a class="finished" aria-haspopup="dialog" aria-controls="preview" href="${route(run.id, kind, id)}">
      <div class="task-label">${icon(kind)}<span class="sr-only">${label}</span><span>${run.endedAt ? 'Last finished' : 'Just finished'}</span>${commit}</div>
      <div class="result-title">${esc(title)}</div>
    </a>${preview}
    <footer class="result-footer">${recordCost(d.usage)}${time}</footer>
  </div>`
}

const viewerLink = r => r.endedAt ? ''
  : `<a class="open-viewer" href="./viewer/${encodeURIComponent(r.id)}" target="_blank" title="Open the 3D viewer at the last commit">${icon('open')}Open viewer</a>`

export function card(r, latest) {
  if (r.error) return `<h2>${esc(runName(r))}</h2><p class="error">Unable to read this run</p>`
  const counts = `<div class="counters">${counters.map(metric => counter(r, metric)).join('')}</div>`
  const tasks = `<div class="task">${finished(latest)}${activity(r)}</div>`
  return `<div class="identity">
    ${r.pull ? `<div class="pull">${pullLink(r)}</div>` : ''}
    <div class="headline">
      <h2><a href="${route(r.id)}">${esc(runName(r))}</a></h2>
      <span class="run-spend"></span>
    </div>
    <a class="token-usage" href="${route(r.id, 'tokens')}"></a>
  </div>
  ${counts + tasks + viewerLink(r)}`
}

export function usageTotal(r, link) {
  const spent = r.tokens?.spent
  if (spent == null || !(r.budget > 0)) {
    if (!link) return spent == null ? '—' : quantity(spent)
    delete link.dataset.level
    link.removeAttribute('title')
    return icon('tokens') + (spent == null ? 'No token data' : `${quantity(spent)} tokens`)
  }
  const share = spent * 100 / r.budget
  const percent = Math.round(share)
  const total = `${spent.toLocaleString()} of ${r.budget.toLocaleString()} tokens`
  const used = Math.min(100, Math.max(0, share)) + '%'
  const label = `<span class="sr-only">Token budget </span>${percent}%`
  if (link) {
    // Keep the bar on the persistent link so new readings transition from the last value.
    link.title = total
    link.dataset.level = share >= 90 ? 'high' : share >= 70 ? 'medium' : 'low'
    link.style.setProperty('--used', used)
    return `${label} used`
  }
  return `<span class="token-pie" aria-hidden="true" style="--used:${used}"></span>
    <span title="${esc(total)}">${label}</span>`
}
