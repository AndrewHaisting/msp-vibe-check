const paths = {
  file: '<path d="M14 2H5v20h14V7l-5-5Zm0 0v6h5M8 12h8m-8 4h6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  tokens: '<path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  compaction: '<path d="M12 2v7m-3-3 3 3 3-3M12 22v-7m-3 3 3-3 3 3M4 12h16"/>',
  pulse: '<path d="M2 12h5l3-9 4 18 3-9h5"/>',
  decision: '<path d="m12 2 10 10-10 10L2 12Z"/><path d="M9 15v-3a2 2 0 0 1 2-2h5m-3-3 3 3-3 3"/>',
  study: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  commit: '<circle cx="12" cy="12" r="5"/><path d="M2 12h5m10 0h5"/>',
  open: '<path d="M14 3h7v7m0-7L10 14M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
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
export const frameUrl = (id, f) => `./frame/${encodeURIComponent(id)}/${encodeURIComponent(f.file)}${f.at ? '?v=' + Math.round(f.at) : ''}`
export const galleryAttrs = (run, frame) => `aria-haspopup="dialog" data-run="${esc(run.id)}" data-file="${esc(frame.file)}"`
export const route = (...parts) => '#/runs/' + parts.map(encodeURIComponent).join('/')

export function duration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60), h = Math.floor(m / 60)
  if (h) return `${h}h ${m % 60}m`
  return m ? `${m}m ${s % 60}s` : `${s}s`
}

export const runName = r => r.id

export function sourceFor(run, cite) {
  const [id, loc] = cite.split('#')
  const source = run.sources?.[id], locator = source?.locators?.[loc]
  const url = [locator?.url, source?.url].find(value => /^https?:\/\//i.test(value))
  const title = source ? source.title + (locator ? ', ' + locator.label : '') : cite
  return { id, title, url }
}

export const isLive = r => !!r.startedAt && !r.endedAt
export const startedRuns = runs => runs.filter(r => r.startedAt || r.error)

const relativeTime = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })
const spans = [['year', 31536e6], ['month', 2592e6], ['week', 6048e5], ['day', 864e5], ['hour', 36e5], ['minute', 6e4]]

export function ago(at, now = Date.now()) {
  const elapsed = Math.max(0, now - Date.parse(at))
  const [unit, size] = spans.find(([, size]) => elapsed >= size) ?? []
  return unit ? relativeTime.format(-Math.floor(elapsed / size), unit) : 'just now'
}

function runDate(r) {
  const at = r.endedAt ?? r.startedAt
  return `<time class="mono" datetime="${esc(at)}" title="${esc(new Date(at).toLocaleString())}">${isLive(r) ? 'started ' : ''}${ago(at)}</time>`
}

const astraRates = { fresh: 8, cached: 0.4, output: 40 }
const opusRates = { fresh: 8, cached: 0.2, output: 20 }
const dollarsPerMillion = {
  'gpt-6': astraRates,
  'gpt-6.3-astra': astraRates,
  'claude-opus-5-6': opusRates,
}

export function estimateCost(tokens, model) {
  const rates = dollarsPerMillion[model?.toLowerCase()]
  if (!rates) return null
  return Object.entries(rates).reduce((sum, [kind, rate]) => sum + tokens[kind] * rate, 0) / 1e6
}

const dollars = cost => cost.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

function runCost({ tokens, model }) {
  if (!tokens) return '<span class="run-cost mono">No token data</span>'
  const cost = estimateCost(tokens, model)
  return `<span class="run-cost">
    ${cost == null ? '' : `<span class="run-dollars">${dollars(cost)}</span>`}
    <span class="mono">${quantity(tokens.spent)} tokens</span>
  </span>`
}

function runRow(r) {
  const [, number, name] = runName(r).match(/^(\d+)-(.+)$/) ?? [null, '', runName(r)]
  return `<li><a href="${route(r.id)}">
    <span class="mono">${number}</span>
    <span class="run-label">
      <span class="run-heading"><span class="run-name">${esc(name)}</span>${isLive(r) ? '<span class="live-tag">Live</span>' : ''}</span>
      ${r.error ? '<span class="mono">Unable to read this run</span>' : runDate(r)}
    </span>
    ${r.error ? '' : runCost(r)}
  </a></li>`
}

export const runList = runs => startedRuns(runs).map(runRow).join('')

function costSummary({ tokens, model }) {
  if (!tokens) return ['—', 'cost']
  const used = quantity(tokens.spent)
  const cost = estimateCost(tokens, model)
  return cost == null ? [used, 'tokens'] : [dollars(cost), `${used} tokens`]
}

function runDuration({ startedAt, endedAt }, now) {
  return startedAt ? duration((endedAt ? Date.parse(endedAt) : now) - Date.parse(startedAt)) : '—'
}

function compactionSummary({ compactions }) {
  if (!compactions) return []
  const { length } = compactions
  return [['compaction', length, length === 1 ? 'compaction' : 'compactions']]
}

export function runSummary(r, now = Date.now()) {
  return [['clock', runDuration(r, now), 'duration'], ...compactionSummary(r), ['tokens', ...costSummary(r)]]
    .map(([symbol, value, label]) => `<div><dt class="mono">${icon(symbol)}${label}</dt><dd>${value}</dd></div>`).join('')
}

export function runCounts({ decisions, research, commits }) {
  const count = (kind, { length }, one, many) =>
    `<span class="kind ${kind}">${icon(kind)}${length} ${length === 1 ? one : many}</span>`
  return count('decision', decisions, 'decision', 'decisions') + count('study', research, 'study', 'studies') +
    count('commit', commits, 'commit', 'commits')
}
