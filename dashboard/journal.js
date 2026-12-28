import { ago, clock, duration, esc, frameUrl, galleryAttrs, icon, quantity, route, sourceFor, words } from './ui.js'

const labels = { pending: 'In progress', decision: 'Decision', study: 'Study', frame: 'Frame', commit: 'Commit' }
const outcome = s => s ? `<span class="outcome ${esc(s)}">${esc(words(s))}</span>` : ''
const link = e => route(e.run.id, e.kind, e.id)
const when = t => t ? `<time title="${esc(new Date(t).toLocaleString())}">${esc(clock(t))}</time>` : ''
const kindLabel = e => `<span class="kind ${e.kind}">${icon(e.kind === 'pending' ? 'pulse' : e.kind)}${labels[e.kind]}</span>`

export function entriesFor(r, section) {
  const entry = (kind, d, id, title, at) => ({
    kind, d, id, title, at, run: r, key: [r.id, kind, id].join('/'),
  })
  if (section === 'commit') return r.commits.map(c => entry('commit', c, c.hash, c.subject, c.at))
  if (section === 'frame') return r.frames.map(f => entry('frame', f, f.file, f.caption || f.file, f.at))
  return [
    ...(section === 'all' ? entriesFor(r, 'commit') : []),
    ...r.decisions.map(d => entry('decision', d, d.id, d.title, d.timestamp)),
    ...r.research.map(d => entry('study', d, d.id, d.question, d.timestamp)),
  ].sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0))
}

function rowTags({ values: tags, kind }, components) {
  const tag = (key, label, values) => values.length
    ? `<span class="tag-${key}"><b>${label}</b> ${esc(values.join(', '))}</span>` : ''
  const linked = kind === 'commit' || kind === 'frame'
  const html = tag('outcome', linked ? 'Decision outcome' : 'Outcome', tags.outcome.map(words)) +
    tag('component', 'Component', tags.component.map(c => components[c] || words(c.replaceAll('-', ' ')))) +
    tag('discipline', 'Discipline', tags.discipline.map(words))
  return html ? `<span class="row-tags">${html}</span>` : ''
}

export function item(e, read, suffix = '', components = {}) {
  const { d, kind } = e
  const meta = kind === 'commit' ? `<code title="${esc(d.hash)}">${esc(d.hash.slice(0, 7))}</code>`
    : esc(words(d.role || ''))
  const label = kind === 'frame'
    ? `<img src="${frameUrl(e.run.id, d)}" loading="lazy" alt="">` : kindLabel(e)
  return `<a class="item ${read.has(e.key) ? '' : 'unread'}" href="${link(e)}${suffix}">
    <span>${label}${meta ? `<span class="item-meta">${meta}</span>` : ''}</span>
    <span class="item-title">${esc(e.title)}${rowTags(e, components)}</span>
    <span class="item-magnitude">${esc(words(d.magnitude || ''))}</span>
    ${when(e.at)}
    ${icon('chevron')}
  </a>`
}

function citation(r, cite, text) {
  const { url, title } = sourceFor(r, cite)
  const label = esc(text ?? title)
  return url ? `<a href="${esc(url)}" title="${esc(title)}" target="_blank" rel="noreferrer">${label}</a>` : label
}

// Journal prose can mix plain text with linked phrases.
function prose(r, value) {
  if (!Array.isArray(value)) return esc(value)
  return value.map(x => typeof x === 'string' ? esc(x) : citation(r, x.cite, x.text)).join('')
}

function metrics(list = []) {
  const groups = Map.groupBy(list, m => m.context ?? '')
  const name = m => /^[a-z]+([A-Z0-9][a-z0-9]*)+$/.test(m)
    ? words(m.replace(/Ms$/, '').replace('Bytes', 'Size').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()) : m
  const value = m => m.unit === 'bytes' && Math.abs(m.value) >= 1e6 ? (m.value / 1e6).toFixed(2) + ' MB'
    : m.value.toLocaleString(undefined, { maximumFractionDigits: 3 }) + (m.unit === 'count' ? '' : ' ' + m.unit)
  return [...groups].map(([context, ms]) => `<table>${context ? `<caption>${esc(context)}</caption>` : ''}
    <tbody>${ms.map(m => `<tr><td>${esc(name(m.metric))}</td><td>${esc(value(m))}</td></tr>`).join('')}</tbody>
  </table>`).join('')
}

const block = (title, html) => html ? `<h3>${title}</h3>${html}` : ''
const para = html => html ? `<p>${html}</p>` : ''
const list = items => items?.length ? `<ul>${items.map(it => `<li>${it}</li>`).join('')}</ul>` : ''
const related = entries => list(entries.map(e => `<a href="${link(e)}">${esc(e.title)}</a>`))

function shot(r, f) {
  const src = frameUrl(r.id, f)
  return `<figure><a href="${src}" ${galleryAttrs(r, f)}>
    <img loading="lazy" src="${src}" alt="${esc(f.caption || f.file)}"></a>
    <figcaption>${f.role ? `<b>${esc(words(f.role))}</b> ` : ''}${esc(f.caption || f.file)}</figcaption>
  </figure>`
}

function decision({ run: r, d }, runs) {
  const studies = (d.researchRefs ?? []).map(ref => {
    const [a, b] = ref.split('/')
    const run = b ? runs.find(x => x.id === a) : r
    const study = run?.research?.find(x => x.id === (b || a))
    return study ? `<a href="${route(run.id, 'study', study.id)}">${esc(study.question)}</a>` : esc(ref)
  })
  const commits = (d.commits ?? []).map(hash => {
    const commit = r.commits.find(c => hash.startsWith(c.hash))
    return commit ? `<a href="${route(r.id, 'commit', commit.hash)}"><code>${esc(commit.hash)}</code> ${esc(commit.subject)}</a>` : esc(hash.slice(0, 7))
  })
  const image = f => {
    const frame = r.frames.find(x => x.file === f.file)
    return frame ? shot(r, { ...frame, ...f }) : para(esc(f.caption))
  }
  const groups = Map.groupBy(d.frames ?? [], frame => frame.pair)
  const shots = [...groups].map(([pair, frames]) => {
    if (pair) frames.sort((a, b) => Number(b.role === 'before') - Number(a.role === 'before'))
    return `<div class="shots">${frames.map(image).join('')}</div>`
  }).join('')
  const trials = (d.attempts ?? []).map(a => `<div class="finding"><b>${esc(a.trial)}</b>
    <p>${esc(a.outcome)} ${esc(a.reason)}</p>${metrics(a.measurements)}</div>`).join('')
  return `<p class="lead">${prose(r, d.result)}</p>
    ${shots}
    ${block('Why now', para(prose(r, d.opportunity)))}
    ${block('Evidence', para(prose(r, d.evidence)))}
    ${block('What it tried', para(prose(r, d.approach)))}
    ${block('Variations', trials)}
    ${block('Measurements', metrics(d.measurements))}
    ${block('Research behind it', list(studies))}
    ${block('Next ideas', list(d.nextIdeas?.map(esc)))}
    ${block('Commits', list(commits))}
    ${block('Checked from', para(esc(words([...(d.viewpoints ?? []), ...(d.conditions ?? [])].join(', ')))))}`
}

function study({ run: r, d }, runs) {
  const used = runs.flatMap(run => (run.decisions ?? [])
    .filter(x => x.researchRefs?.some(ref => ref === r.id + '/' + d.id || (run === r && ref === d.id)))
    .map(x => ({ run, kind: 'decision', ...x })))
  const cited = new Set()
  const cites = ids => ids?.length ? `<div class="citations">${ids.map(id => citation(r, id)).join('')}</div>` : ''
  const findings = d.findings.map(f => {
    const refs = f.citations?.map(c => c.cite)
    refs?.forEach(id => cited.add(id.split('#')[0]))
    return `<div class="finding"><b>${esc(words(f.basis))}</b>${para(esc(f.text))}${cites(refs)}</div>`
  }).join('')
  return `<p class="lead">${esc(d.application)}</p>
    ${block('Findings', findings)}
    ${block('Limitations', para(esc(d.limitations)))}
    ${block('Decisions that used it', related(used))}
    ${block('Also consulted', cites(d.sourcesConsulted?.filter(id => !cited.has(id))))}`
}

const plainText = value => Array.isArray(value)
  ? value.map(part => typeof part === 'string' ? part : part.text ?? '').join('') : value ?? ''

function resultFrame({ run, d }) {
  const available = (d.frames ?? []).filter(f => run.frames.some(x => x.file === f.file))
  const chosen = available.find(f => f.role === 'after') ?? available.find(f => f.role === 'trial') ?? available[0]
  return chosen && { ...run.frames.find(f => f.file === chosen.file), ...chosen }
}

function currentWork(r) {
  if (!r.now) return `<div class="spot current idle">
    <span class="spot-label">Working on</span>
    <strong>Choosing what to do next</strong>
  </div>`
  const { title, research, startedAt } = r.now
  const kind = research ? 'study' : 'decision'
  const body = `<span class="spot-label">Working on</span>
    <strong>${esc(title)}</strong>
    <span class="spot-meta"><span class="kind ${kind}">${icon(kind)}${labels[kind]}</span>${startedAt ? `<span>started ${ago(startedAt)}</span>` : ''}</span>`
  return startedAt ? `<a class="spot current" href="${route(r.id, 'pending', startedAt)}">${body}</a>`
    : `<div class="spot current">${body}</div>`
}

function finishedWork(e) {
  if (!e) return ''
  const frame = resultFrame(e)
  const summary = plainText(e.kind === 'study' ? e.d.application : e.d.result)
  return `<a class="spot" href="${link(e)}">
    <span class="spot-label">Just finished</span>
    <strong>${esc(e.title)}</strong>
    ${summary ? `<span class="spot-summary">${esc(summary)}</span>` : ''}
    ${frame ? `<img src="${frameUrl(e.run.id, frame)}" alt="${esc(frame.caption || frame.file)}">` : ''}
    <span class="spot-meta">${kindLabel(e)}${outcome(e.d.outcome)}${e.at ? `<span>${ago(e.at)}</span>` : ''}</span>
  </a>`
}

export const spotlight = r => currentWork(r) + finishedWork(entriesFor(r, 'journal')[0])

export function tokenDetail(r) {
  const t = r.tokens
  if (!t) return '<h2>Token usage</h2><p>No token usage reported.</p>'
  const rows = [['New input', t.fresh], ['Output', t.output], ['Total used', t.spent],
    ['Cached input (excluded)', t.cached]]
  if (r.budget != null) rows.push(['Budget', r.budget], ['Remaining', Math.max(0, r.budget - t.spent)])
  return `<h2>Token usage</h2><table><tbody>${rows.map(([label, value]) =>
    `<tr><td>${label}</td><td>${value.toLocaleString()}</td></tr>`).join('')}</tbody></table>`
}

export function detail(e, { runs, components }) {
  const { run: r, d } = e
  const title = e.kind === 'frame' ? d.file : e.title
  const head = `<div class="entry-top">${kindLabel(e)} ${outcome(d.outcome)} ${when(e.at)}</div>
    <h2>${esc(title)}</h2>`
  if (e.kind === 'pending') {
    const since = Date.parse(d.startedAt)
    const commits = entriesFor(r, 'commit').filter(c => Date.parse(c.at) >= since)
    const frames = r.frames.filter(f => f.at >= since)
    return head + para(`${d.research ? 'Research' : 'Work'} started at ${esc(clock(d.startedAt))}. The completed entry will appear here.`) +
      block('Commits since starting', related(commits)) +
      (frames.length ? `<h3>Frames since starting</h3><div class="shots">${frames.map(f => shot(r, f)).join('')}</div>` : '')
  }
  if (e.kind === 'commit' || e.kind === 'frame') {
    const decisions = entriesFor(r, 'journal').filter(x => x.kind === 'decision' &&
      (e.kind === 'commit' ? x.d.commits?.some(h => h.startsWith(d.hash)) : x.d.frames?.some(f => f.file === d.file)))
    return head + (e.kind === 'commit' ? `<code>${esc(d.hash)}</code>` : shot(r, d)) +
      block('Related decisions', related(decisions))
  }
  const u = d.usage
  const facts = [
    d.magnitude && words(d.magnitude) + ' reach',
    d.startedAt && d.timestamp && duration(Date.parse(d.timestamp) - Date.parse(d.startedAt)),
    u && quantity(u.inputTokens - u.cachedInputTokens + u.outputTokens) + ' tokens',
    d.components?.map(c => components?.[c] ?? words(c.replaceAll('-', ' '))).join(', '),
    (d.disciplines ?? d.directions)?.map(words).join(', '),
    d.reconstructed && 'Written after the fact',
  ].filter(Boolean)
  return head + `<div class="facts">${facts.map(f => `<span>${esc(f)}</span>`).join('')}</div>` +
    (e.kind === 'decision' ? decision(e, runs) : study(e, runs))
}

export function pager(picked, shown, suffix = '', sorted = false) {
  const i = shown.indexOf(picked)
  const newer = shown[i - 1], older = shown[i + 1]
  return `<nav class="pager" aria-label="Browse entries">
    ${newer ? `<a href="${link(newer)}${suffix}" title="${esc(newer.title)}">${icon('left')} ${sorted ? 'Previous' : 'Newer'}</a>` : ''}
    ${older ? `<a href="${link(older)}${suffix}" title="${esc(older.title)}">${sorted ? 'Next' : 'Older'} ${icon('right')}</a>` : ''}
  </nav>`
}
