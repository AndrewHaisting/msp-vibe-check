import { usageTotal, card, esc, frameUrl, icon, route, runName, updateClocks, words } from './ui.js'
import { tokenDetail, detail, entriesFor, item, pager } from './journal.js'

const by = id => document.getElementById(id)
const $cards = by('cards'), $run = by('run'), $entries = by('entries'), $reader = by('reader')
const get = (key, fallback) => { try { return JSON.parse(localStorage[key]) ?? fallback } catch { return fallback } }
const save = (key, value) => { try { localStorage[key] = JSON.stringify(value) } catch { /* private browsing */ } }
const read = new Set(get('readEntries', []))
let data, lastSync, inFlight

// Keep stable content mounted while durations, counters and usage change.
function put(el, html) {
  if (el.markup === html) return
  el.innerHTML = html
  el.markup = html
}

function theme(mode) {
  document.documentElement.style.colorScheme = mode
  by('theme').innerHTML = icon(mode === 'dark' ? 'sun' : 'moon')
  by('theme').ariaLabel = by('theme').title = `Use ${mode === 'dark' ? 'light' : 'dark'} theme`
}
theme(get('riverTheme', 'dark'))
by('theme').onclick = () => {
  const mode = document.documentElement.style.colorScheme === 'dark' ? 'light' : 'dark'
  theme(mode)
  save('riverTheme', mode)
}


let layout = get('riverLayout', 'cards') === 'list' ? 'list' : 'cards'
let sortKey = 'id', direction = -1
const byId = (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })

function sortValue(r) {
  if (sortKey === 'activity') {
    const starts = Date.parse(r.now?.startedAt) || 0
    const latest = (time, entry) => Math.max(time, Date.parse(entry.timestamp) || 0)
    const finished = r.research.reduce(latest, r.decisions.reduce(latest, 0))
    return Math.max(starts, finished || Date.parse(r.commits[0]?.at) || 0) || null
  }
  if (sortKey === 'tokens') return r.tokens?.spent
  return r[sortKey]?.length
}

function compareRuns(a, b) {
  if (sortKey === 'id') return direction * byId(a, b)
  const x = a.error ? null : sortValue(a), y = b.error ? null : sortValue(b)
  if (x == null || y == null) return Number(x == null) - Number(y == null) || byId(a, b)
  return direction * (x - y) || byId(a, b)
}

for (const button of by('layout').children) {
  button.innerHTML = icon(button.dataset.layout)
  button.onclick = () => {
    layout = button.dataset.layout
    save('riverLayout', layout)
    render()
  }
}
const sortButtons = by('columns').querySelectorAll('[data-sort]')
for (const button of sortButtons) {
  button.onclick = () => {
    const key = button.dataset.sort
    direction = key === sortKey ? -direction : -1
    sortKey = key
    render()
  }
}

const cards = new Map()
let initialized = false

// Trace two rounded half-perimeters at the same speed, regardless of card size.
function sparkle(next) {
  const { width, height } = next.getBoundingClientRect()
  const radius = parseFloat(getComputedStyle(next).borderRadius)
  const half = width / 2
  const path = `M${half} 0 H${width - radius} Q${width} 0 ${width} ${radius}
    V${height - radius} Q${width} ${height} ${width - radius} ${height} H${half}`
  const streak = `<path pathLength="100" d="${path}"/><path class="glint" pathLength="100" d="${path}"/>`
  next.insertAdjacentHTML('beforeend', `<svg class="sparkle" aria-hidden="true">
    ${streak}<g transform="translate(${width} 0) scale(-1 1)">${streak}</g>
  </svg>`)
}

function promote(previous, task) {
  const result = task.firstElementChild
  const following = task.lastElementChild
  const next = previous.querySelector('.next')
  const outgoing = previous.querySelector('.result')
  const height = task.offsetHeight
  previous.inert = true
  previous.classList.add('outgoing')
  previous.style.setProperty('--spark', getComputedStyle(result).getPropertyValue('--category'))
  task.append(previous)
  const distance = next.getBoundingClientRect().top - result.getBoundingClientRect().top
  sparkle(next)

  // The glow and tiny shake lead into one shared movement for both titles.
  const lift = { delay: 650, duration: 450, easing: 'cubic-bezier(.32,0,.16,1)', fill: 'backwards' }
  const up = `translateY(-${distance}px)`
  outgoing?.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-12px)' }],
    { delay: 520, duration: 210, fill: 'forwards' })
  next.animate([
    { transform: 'none', opacity: 1 }, { offset: .18, opacity: 1 },
    { offset: .44, opacity: 0 }, { transform: up, opacity: 0 },
  ], { ...lift, fill: 'forwards' })
  task.animate([{ height: previous.offsetHeight + 'px' }, { height: height + 'px' }], lift)
  following.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1 }],
    { delay: 990, duration: 260, fill: 'backwards' })
  const crop = Math.max(0, result.offsetHeight - next.offsetHeight)
  const arrival = result.animate([
    { opacity: 0, transform: `translateY(${distance}px)`, clipPath: `inset(0 0 ${crop}px round 12px)` },
    { offset: .29, opacity: 0 }, { offset: .64, opacity: 1 },
    { opacity: 1, transform: 'none', clipPath: 'inset(0 round 12px)' },
  ], lift)
  result.inert = true
  return arrival.finished.then(() => {
    previous.remove()
    result.inert = false
  })
}

function overview() {
  const list = layout === 'list'
  const runs = list ? [...data.runs].sort(compareRuns) : [...data.runs].sort((a, b) => byId(b, a))
  by('overview').classList.toggle('list', list)
  by('columns').hidden = !list || !runs.length
  for (const button of by('layout').children) button.ariaPressed = String(layout === button.dataset.layout)
  for (const button of sortButtons) {
    const active = button.dataset.sort === sortKey
    button.dataset.order = active ? (direction === 1 ? 'asc' : 'desc') : ''
    button.ariaLabel = button.textContent + (active ? (direction === 1 ? ', ascending' : ', descending') : '')
  }
  for (const [id, el] of cards) {
    if (runs.some(r => r.id === id)) continue
    el.remove()
    cards.delete(id)
  }
  const announcements = []
  runs.forEach((r, index) => {
    let el = cards.get(r.id)
    if (!el) {
      el = document.createElement('article')
      el.className = 'card'
      cards.set(r.id, el)
      if (initialized) {
        el.classList.add('fresh')
        announcements.push('New run, ' + runName(r))
      }
    }
    if ($cards.children[index] !== el) $cards.insertBefore(el, $cards.children[index] ?? null)
    const latest = !r.error && (entriesFor(r, 'journal')[0] ?? entriesFor(r, 'commit')[0])
    const previous = el.pendingStart && el.pendingStart === latest?.d?.startedAt &&
      latest.key !== el.latest?.key && !matchMedia('(prefers-reduced-motion: reduce)').matches &&
      el.querySelector('.task > .next')?.parentElement
    el.pendingStart = r.now?.startedAt
    el.latest = latest
    el.classList.toggle('ended', !!r.endedAt)
    put(el, card(r, el.latest, list))
    if (r.error) return
    const usage = el.querySelector('.token-usage')
    put(usage, usageTotal(r, usage))
    const arrival = previous && promote(previous, el.querySelector('.task'))
    // The first snapshot establishes the baseline. Heartbeats and token ticks
    // must never look like new journal activity.
    const counts = {}
    for (const cell of el.querySelectorAll('[data-metric]')) {
      const key = cell.dataset.metric
      counts[key] = r[key].length
      const delta = counts[key] - el.counts?.[key]
      if (delta > 0) {
        if (arrival) {
          const value = cell.querySelector('strong').lastChild
          value.textContent = el.counts[key]
          arrival.then(() => {
            value.textContent = counts[key]
            cell.dataset.delta = '+' + delta
          })
        } else cell.dataset.delta = '+' + delta
        announcements.push(`${runName(r)}, ${cell.lastElementChild.textContent} increased to ${counts[key]}`)
      }
    }
    el.counts = counts
  })
  initialized = true
  by('updates').textContent = announcements.join('. ')
}
$cards.addEventListener('animationend', e => {
  if (e.animationName === 'highlight') e.target.classList.remove('fresh')
  if (e.animationName === 'increment') delete e.target.dataset.delta
  if (e.animationName === 'ripple') e.target.classList.remove('pressed')
})

const modified = event => event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
const docLabels = {
  'prompt.md': 'PROMPT.md', 'project.md': 'PROJECT.md',
  'agent-instructions.md': 'AGENTS.md', 'journal-instructions.md': 'JOURNAL.md',
}
const docDialog = by('document'), markdown = by('markdown'), copy = by('doc-copy')
const download = by('doc-download'), status = by('doc-status')
copy.innerHTML = icon('copy')
download.innerHTML = icon('download')
by('doc-close').innerHTML = icon('close')
by('doc-close').onclick = () => docDialog.close()
docDialog.onclick = e => { if (e.target === docDialog) docDialog.close() }

// Render Markdown without allowing raw HTML, remote images or arbitrary URL schemes.
const renderer = {
  html: ({ text }) => esc(text),
  image: ({ text }) => esc(text),
  link({ href, tokens }) {
    const label = this.parser.parseInline(tokens)
    if (/^https?:\/\//i.test(href)) return `<a href="${esc(href)}" target="_blank" rel="noreferrer">${label}</a>`
    const file = { 'runs/PROJECT.md': 'project.md', 'journal/README.md': 'journal-instructions.md' }[href]
    if (file) return `<button data-doc="${esc(file)}">${label}</button>`
    if (href.startsWith('#')) return `<button data-heading="${esc(href.slice(1))}">${label}</button>`
    return label
  },
}

let request, feedback
async function showDocument(link) {
  request?.abort()
  const controller = request = new AbortController()
  const file = link.pathname.split('/').pop()
  by('doc-name').textContent = file
  download.href = link.href
  download.download = file
  copy.disabled = true
  status.textContent = ''
  markdown.textContent = 'Loading…'
  if (!docDialog.open) docDialog.showModal()
  markdown.focus()
  try {
    const [response, { Marked }] = await Promise.all([
      fetch(link.href, { signal: controller.signal }), import('./marked.js'),
    ])
    if (!response.ok) throw Error()
    const source = await response.text()
    if (controller.signal.aborted) return
    markdown.innerHTML = new Marked({ renderer }).parse(source)
    markdown.scrollTop = 0
    copy.disabled = false
    copy.onclick = async () => {
      let message = 'Copied'
      try { await navigator.clipboard.writeText(source) } catch { message = 'Copy failed' }
      if (controller.signal.aborted) return
      clearTimeout(feedback)
      status.textContent = message
      feedback = setTimeout(() => { status.textContent = '' }, 2000)
    }
  } catch {
    if (!controller.signal.aborted) markdown.textContent = 'Unable to open this document.'
  }
}
docDialog.onclose = () => request?.abort()
by('documents').onclick = event => {
  const link = event.target.closest('a')
  if (!link || modified(event)) return
  event.preventDefault()
  showDocument(link)
}
markdown.onclick = event => {
  const button = event.target.closest('button')
  if (!button) return
  const { doc, heading } = button.dataset
  if (doc) {
    const link = [...by('documents').children].find(a => a.pathname.endsWith('/' + doc))
    if (link) showDocument(link)
  } else if (heading) {
    const slug = el => el.textContent.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replaceAll(' ', '-')
    const target = [...markdown.querySelectorAll('h1,h2,h3,h4,h5,h6')].find(el => slug(el) === heading)
    if (target) markdown.scrollTop += target.getBoundingClientRect().top - markdown.getBoundingClientRect().top - 16
  }
}

const preview = by('preview'), previewReader = by('preview-reader')
const previewLink = by('preview-link')
let previewCard
previewLink.innerHTML = icon('open')
by('preview-close').innerHTML = icon('close')
by('preview-close').onclick = () => preview.close()
preview.onclick = event => {
  if (event.target === preview) preview.close()
}
function previewTarget(event) {
  if (modified(event) || event.target.closest('a:not(.finished)')) return
  return event.target.closest('.result')
}
$cards.addEventListener('pointerdown', event => {
  const result = previewTarget(event)
  if (!result || event.button !== 0 || !event.isPrimary || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const { left, top } = result.getBoundingClientRect()
  result.style.setProperty('--origin', `${event.clientX - left}px ${event.clientY - top}px`)
  result.classList.add('pressed')
})
$cards.addEventListener('click', event => {
  const result = previewTarget(event)
  if (!result) return
  event.preventDefault()
  previewCard = result.closest('.card')
  // Keep the record and its link together, even if polling replaces the card.
  const entry = previewCard.latest
  const trigger = result.querySelector('.finished')
  trigger.focus({ preventScroll: true })
  by('preview-run').textContent = runName(entry.run)
  previewLink.href = trigger.href
  previewReader.innerHTML = readEntry(entry)
  previewReader.querySelector('h2').id = 'preview-title'
  preview.showModal()
  previewReader.scrollTop = 0
})
preview.onclose = () => {
  if (preview.open) return
  previewReader.replaceChildren()
  // Native focus restoration needs a fallback if the original link was replaced.
  if (!by('overview').hidden && !by('overview').contains(document.activeElement)) {
    const target = (previewCard.isConnected && previewCard.querySelector('.finished')) || by('overview-heading')
    target.focus({ preventScroll: true })
  }
  previewCard = null
}

const gallery = by('gallery')
const photo = by('gallery-image')
const previous = by('gallery-prev'), next = by('gallery-next')
let galleryRun, frameIndex
function showFrame(step) {
  // Hold the opening snapshot so polling cannot move the current frame.
  const { id, frames } = galleryRun
  if (frameIndex + step < 0 || frameIndex + step >= frames.length) return
  frameIndex += step
  previous.disabled = frameIndex === 0
  next.disabled = frameIndex === frames.length - 1
  const frame = frames[frameIndex]
  photo.src = frameUrl(id, frame)
  photo.alt = frame.caption || frame.file
  by('gallery-caption').textContent = frame.caption || frame.file
  by('gallery-info').textContent = [frame.role && words(frame.role), frame.caption && frame.file]
    .filter(Boolean).join(' · ')
  by('gallery-position').textContent = `${frameIndex + 1} / ${frames.length}`
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-run][data-file]')
  if (!link || modified(event)) return
  const run = data.runs.find(r => r.id === link.dataset.run)
  const index = run?.frames?.findIndex(f => f.file === link.dataset.file) ?? -1
  if (index < 0) return
  event.preventDefault()
  galleryRun = run
  frameIndex = index
  by('gallery-title').textContent = runName(run)
  showFrame(0)
  gallery.showModal()
})
previous.innerHTML = icon('left')
next.innerHTML = icon('right')
by('gallery-close').innerHTML = icon('close')
previous.onclick = () => showFrame(-1)
next.onclick = () => showFrame(1)
by('gallery-close').onclick = () => gallery.close()
document.addEventListener('keydown', event => {
  if (!gallery.open) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  showFrame(event.key === 'ArrowLeft' ? -1 : 1)
})
gallery.onclick = event => {
  if (event.target === gallery) gallery.close()
}
gallery.onclose = () => {
  galleryRun = null
  photo.removeAttribute('src')
}
let touch
photo.addEventListener('touchstart', event => {
  touch = event.touches.length === 1 ? event.touches[0] : null
}, { passive: true })
photo.addEventListener('touchend', event => {
  if (!touch) return
  const dx = event.changedTouches[0].clientX - touch.clientX
  const dy = event.changedTouches[0].clientY - touch.clientY
  if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) showFrame(dx < 0 ? 1 : -1)
  touch = null
})

function locationParts() {
  const [view, id, kind, entry] = location.hash.slice(2).split('?')[0].split('/').map(s => {
    try { return decodeURIComponent(s) } catch { return s }
  })
  // Old journal bookmarks point at the same run-scoped entries.
  if (view !== 'runs' && view !== 'journal') return {}
  const params = new URLSearchParams(location.hash.split('?')[1])
  if (!entry && (Object.hasOwn(types, kind) || kind === 'all')) params.set('type', kind)
  if (params.get('type') === 'all') params.delete('type')
  return { id, kind, entry, params, key: entry && [id, kind, entry].join('/') }
}

const back = by('back')
back.innerHTML = icon('left')
function setBackLink(target) {
  back.href = target || '#/'
  back.ariaLabel = back.title = target ? 'Back to list' : 'All runs'
}

const types = { decision: 'Decisions', study: 'Studies', commit: 'Commits', frame: 'Frames' }
const fields = {
  outcome: 'Outcome', component: 'Component', status: 'Read status', magnitude: 'Magnitude',
  discipline: 'Discipline', direction: 'Study direction', origin: 'Origin', prompt: 'Prompt',
  viewpoint: 'Viewpoint', condition: 'Condition', role: 'Frame role', metric: 'Measurement',
  source: 'Source', has: 'Has', duration: 'Duration', tokens: 'Tokens used', day: 'Date',
}
const filters = by('filters')
const mainFields = ['type', 'outcome', 'component']
const timeOf = e => typeof e.at === 'number' ? e.at : Date.parse(e.at)

function facets(e) {
  const { d, kind, run } = e
  const refs = [...(d.sourcesConsulted || [])]
  function collect(value) {
    if (!value || typeof value !== 'object') return
    if (value.cite) refs.push(value.cite.split('#')[0])
    else Object.values(value).forEach(collect)
  }
  collect(d)
  const linked = kind === 'frame' ? run.decisions.filter(x => x.frames?.some(f => f.file === d.file))
    : kind === 'commit' ? run.decisions.filter(x => x.commits?.some(h => h.startsWith(d.hash))) : []
  const linkedValues = key => [...new Set(linked.flatMap(x => x[key] || []))]
  const measurements = [...(d.measurements || []), ...(d.attempts || []).flatMap(a => a.measurements || [])]
  const minutes = (timeOf(e) - Date.parse(d.startedAt)) / 60000
  const usage = d.usage
  const spent = usage && usage.inputTokens - usage.cachedInputTokens + usage.outputTokens
  return {
    outcome: d.outcome ? [d.outcome] : linkedValues('outcome'), component: d.components ?? linkedValues('components'),
    status: read.has(e.key) ? 'Read' : 'Unread', magnitude: d.magnitude,
    discipline: d.disciplines ?? linkedValues('disciplines'), direction: d.directions, origin: d.origin, prompt: d.promptRefs,
    viewpoint: d.viewpoints, condition: d.conditions, role: d.role, source: refs,
    metric: measurements.map(m => m.metric),
    has: [d.frames?.length && 'Frames', d.commits?.length && 'Commits', refs.length && 'Sources',
      d.researchRefs?.length && 'Studies', d.attempts?.length && 'Variations', linked.length && 'Related decisions',
      measurements.length && 'Measurements', d.nextIdeas?.length && 'Next ideas', usage && 'Token usage'].filter(Boolean),
    duration: Number.isFinite(minutes) ? minutes < 2 ? 'Under 2 min' : minutes < 5 ? '2–5 min' : '5+ min' : null,
    tokens: Number.isFinite(spent) ? spent < 25000 ? 'Under 25K' : spent < 100000 ? '25K–100K' : '100K+' : null,
    day: new Date(timeOf(e)).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
  }
}

function listUrl(id, params) {
  const rest = new URLSearchParams(params)
  const type = rest.get('type')
  rest.delete('type')
  return (type ? route(id, type) : route(id)) + (rest.size ? '?' + rest : '')
}

function filterRows(entries, params) {
  const type = params.get('type')
  const pool = entries.filter(e => !type || e.kind === type)
  return pool.map(e => ({ ...e, values: facets(e) }))
}

const magnitudes = ['tiny', 'small', 'medium', 'large', 'massive']
const magnitudeSort = by('sort-magnitude')
magnitudeSort.onclick = () => {
  const { params } = locationParts()
  const sort = params.get('sort')
  if (sort === 'asc') params.delete('sort')
  else params.set('sort', sort === 'desc' ? 'asc' : 'desc')
  applyFilters(params)
}

function filterList(entries, params, key) {
  const rows = filterRows(entries, params)
  const active = Object.keys(fields).filter(k => params.has(k))
  const matches = (row, skip) => active.every(k => k === skip || [row.values[k]].flat().includes(params.get(k)))
  const shown = rows.filter(row => matches(row) || (key && row.key === key && matches(row, 'status')))

  const sort = params.get('sort')
  if (sort) {
    // Keep entries without a magnitude last and preserve newest-first order within each size.
    const rank = e => {
      const index = magnitudes.indexOf(e.d.magnitude)
      return index < 0 ? magnitudes.length : sort === 'asc' ? index : -index
    }
    shown.sort((a, b) => rank(a) - rank(b))
  }
  if (key) return shown
  magnitudeSort.dataset.sortOrder = sort || ''
  magnitudeSort.firstElementChild.textContent = sort === 'desc' ? '↓' : sort === 'asc' ? '↑' : '↕'
  magnitudeSort.ariaLabel = magnitudeSort.title = sort === 'desc' ? 'Magnitude, largest first. Sort smallest first'
    : sort === 'asc' ? 'Magnitude, smallest first. Restore newest first' : 'Sort by magnitude, largest first'

  const run = entries[0]?.run
  const label = (k, value) => (k === 'component' && data.components?.[value]) ||
    (k === 'source' && run?.sources?.[value]?.title) || words(value.replace(/([a-z])([A-Z])/g, '$1 $2'))
  const option = (value, name) => `<option value="${esc(value)}">${esc(name)}</option>`
  showType(params.get('type'))
  const menus = {}
  for (const k of Object.keys(fields)) {
    const choices = new Set(rows.flatMap(row => row.values[k]).filter(Boolean))
    if (params.has(k)) choices.add(params.get(k))
    if (!choices.size && !mainFields.includes(k)) continue
    menus[k] = option('', 'Any') + [...choices].sort((a, b) => k === 'magnitude'
      ? magnitudes.indexOf(a) - magnitudes.indexOf(b) : label(k, a).localeCompare(label(k, b)))
      .map(value => option(value, label(k, value))).join('')
  }
  for (const [k, select] of Object.entries(controls)) {
    select.parentElement.hidden = !menus[k]
    put(select, menus[k] || '')
    select.value = params.get(k) || ''
    select.disabled = select.length < 2
    select.classList.toggle('selected', params.has(k))
  }
  const count = active.filter(k => !mainFields.includes(k)).length
  by('more-label').textContent = count ? `More filters (${count})` : 'More filters'
  by('result-count').textContent = `${shown.length} of ${rows.length} entries`
  by('reset').disabled = !active.length && !params.has('type')
  return shown
}

const picker = by('history-picker'), trigger = by('history-trigger'), menu = by('history-menu')
const historyTypes = { '': 'Full History', ...types }
const typeIcon = type => icon(type || 'journal')
menu.innerHTML = Object.entries(historyTypes).map(([type, name]) =>
  `<button type="button" role="menuitemradio" data-type="${type}">${typeIcon(type)}${name}</button>`).join('')

function showType(type) {
  const value = Object.hasOwn(types, type) ? type : ''
  by('history-type').value = value
  put(trigger, typeIcon(value) + historyTypes[value] + icon('chevron'))
  for (const option of menu.children) option.ariaChecked = String(option.dataset.type === value)
}
function toggleHistory(open) {
  trigger.ariaExpanded = String(open)
  menu.hidden = !open
  if (open) menu.querySelector('[aria-checked="true"]').focus({ preventScroll: true })
}
trigger.onclick = () => toggleHistory(menu.hidden)
menu.onclick = event => {
  const option = event.target.closest('button')
  if (!option) return
  toggleHistory(false)
  trigger.focus({ preventScroll: true })
  by('history-type').value = option.dataset.type
  by('history-type').dispatchEvent(new Event('change', { bubbles: true }))
}
picker.onkeydown = event => {
  const options = [...menu.children]
  const index = options.indexOf(document.activeElement)
  if (event.key === 'Escape') {
    toggleHistory(false)
    trigger.focus()
  } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
    event.preventDefault()
    if (menu.hidden) return toggleHistory(true)
    const step = event.key === 'ArrowUp' ? -1 : 1
    options[event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 :
      (index + step + options.length) % options.length].focus()
  }
}
function dismissHistory(event) {
  if (!menu.hidden && !picker.contains(event.target)) toggleHistory(false)
}
document.addEventListener('pointerdown', dismissHistory)
document.addEventListener('focusin', dismissHistory)

const controls = {}
for (const [name, title] of Object.entries(fields)) {
  const label = document.createElement('label')
  label.textContent = title
  const select = controls[name] = document.createElement('select')
  select.name = name
  label.append(select)
  by(mainFields.includes(name) ? 'primary' : 'extra').append(label)
}
by('more').innerHTML = '<span id="more-label"></span>' + icon('chevron')
by('more').onclick = () => {
  by('extra').hidden = !by('extra').hidden
  by('more').ariaExpanded = String(!by('extra').hidden)
}
function changeFilters(params) {
  const sort = locationParts().params.get('sort')
  if (sort) params.set('sort', sort)
  applyFilters(params)
}
function applyFilters(params) {
  history.replaceState(null, '', listUrl(locationParts().id, params))
  render()
}
filters.onchange = event => {
  const params = new URLSearchParams([...new FormData(filters)].filter(([, v]) => v))
  if (event.target.name === 'type') {
    const run = data.runs.find(r => r.id === locationParts().id)
    const rows = filterRows(activity(run), params)
    for (const k of Object.keys(fields)) {
      if (params.has(k) && !rows.some(row => [row.values[k]].flat().includes(params.get(k)))) params.delete(k)
    }
  }
  changeFilters(params)
}
by('reset').onclick = () => changeFilters(new URLSearchParams())

function tokenRatio({ tokens, budget }) {
  if (tokens?.spent == null || !(budget > 0)) return ''
  const format = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
  const used = format.format(tokens.spent)
  const limit = format.format(budget)
  const unit = limit.match(/[KMBT]$/)?.[0]
  const amount = unit && used.endsWith(unit) ? used.slice(0, -1) : used
  return ` <span class="token-ratio">(${amount}/${limit})</span>`
}

function renderTotals(r) {
  const stats = [
    ['decision', 'Decisions', r.decisions.length],
    ['study', 'Studies', r.research.length],
    ['commit', 'Commits', r.commits.length],
  ]
  put(by('totals'), stats.map(([type, label, count]) =>
    `<div>
      <strong>${count}</strong>
      <span class="kind ${type}">${icon(type)}${label}</span>
    </div>`).join('') + `
    <div class="total-usage">
      <b>${usageTotal(r)}</b>
      <span class="kind">${icon('tokens')}Tokens used${tokenRatio(r)}</span>
    </div>`)
}

function activity(r) {
  return [...entriesFor(r, 'all'), ...entriesFor(r, 'frame')].sort((a, b) => timeOf(b) - timeOf(a))
}

function renderRun(r, { kind, key, entry, params }) {
  const reading = !!key || kind === 'tokens'
  $run.classList.toggle('reading', reading)
  $entries.hidden = by('totals').hidden = filters.hidden = by('results').hidden = reading
  $reader.hidden = !reading
  setBackLink(key ? listUrl(r.id, params) : null)
  if (kind === 'tokens') return put($reader, tokenDetail(r))

  const entries = activity(r)
  const shown = filterList(entries, params, key)
  const suffix = params.size ? '?' + esc(params.toString()) : ''
  if (!reading) {
    renderTotals(r)
    const empty = params.size ? 'No entries match these filters.' : 'No activity yet.'
    put($entries, shown.map(e => item(e, read, suffix, data.components)).join('') || `<p class="message">${empty}</p>`)
    return
  }

  let picked = shown.find(e => e.key === key) || entries.find(e => e.key === key)
  if (kind === 'pending') {
    // A completed task keeps its original start timestamp.
    picked = entries.find(e => ['decision', 'study'].includes(e.kind) && e.d.startedAt === entry)
    if (picked) history.replaceState(history.state, '', route(r.id, picked.kind, picked.id))
    else if (r.now?.startedAt === entry)
      picked = { run: r, kind, key, id: entry, d: r.now, title: r.now.title, at: entry }
  }
  if (!picked) return put($reader, '<p class="message">This entry is unavailable.</p>')
  const navigation = shown.includes(picked) && shown.length > 1 ? pager(picked, shown, suffix, params.has('sort')) : ''
  put($reader, readEntry(picked) + navigation)
}

function readEntry(entry) {
  if (!read.has(entry.key)) {
    read.add(entry.key)
    save('readEntries', [...read])
  }
  const count = entry.run.uncommitted
  const info = entry.kind === 'commit' ? `<p class="path-count">${count} uncommitted path${count === 1 ? '' : 's'}</p>` : ''
  return info + detail(entry, data)
}

function render() {
  if (!data) return
  const parts = locationParts()
  const { id } = parts
  const run = data.runs.find(r => r.id === id)
  by('overview').hidden = !!id
  $run.hidden = !run || !!run.error
  by('sync').hidden = !$run.hidden
  by('live').dataset.finished = String(!!run?.endedAt)
  document.title = run ? runName(run) + ' · journal-gui' : 'journal-gui'
  const message = id && !run ? 'This run is unavailable.' : run?.error
    || (!data.runs.length ? 'No runs found.' : '')
  by('message').hidden = !message
  put(by('message'), (id ? '<a href="#/">All runs</a> · ' : '') + esc(message))
  if (!id) {
    overview()
  } else if (!$run.hidden) {
    put(by('run-heading'), esc(runName(run)))
    put(by('documents'), (run.documents || []).map(file =>
      `<a href="/input/${encodeURIComponent(id)}/${esc(file)}" aria-haspopup="dialog">${icon('file')}${esc(docLabels[file])}</a>`).join(''))
    renderRun(run, parts)
  }
  tick()
}

// Preserve the visible row, including when new entries arrive while reading.
let origin
$entries.addEventListener('click', event => {
  const row = event.target.closest('.item')
  if (!row || modified(event)) return
  origin = { hash: location.hash, row: row.hash, top: row.getBoundingClientRect().top }
})
history.scrollRestoration = 'manual'
addEventListener('hashchange', () => {
  if (docDialog.open) docDialog.close()
  if (gallery.open) gallery.close()
  if (preview.open) preview.close()
  const { id, key } = locationParts()
  render()
  const row = !key && origin?.hash === location.hash &&
    [...$entries.querySelectorAll('.item')].find(el => el.hash === origin.row)
  if (row) {
    scrollBy(0, row.getBoundingClientRect().top - origin.top)
    row.focus({ preventScroll: true })
  } else {
    scrollTo(0, 0)
    const target = key ? $reader : by(id ? 'run-heading' : 'overview-heading')
    target.focus({ preventScroll: true })
  }
  if (!key) origin = null
})

function tick() {
  if (document.hidden) return
  updateClocks($run.hidden ? $cards : $run)
  if (lastSync && Date.now() - lastSync > 20000) by('sync').textContent = 'Reconnecting'
  const live = by('live')
  const state = live.dataset.finished === 'true' ? 'Ended' : by('sync').textContent || 'Live'
  if (live.textContent !== state) {
    live.dataset.state = state
    live.textContent = state
  }
}

async function load() {
  if (document.hidden || inFlight) return
  inFlight = true
  try {
    const res = await fetch('/api', { signal: AbortSignal.timeout(12000) })
    if (!res.ok) throw new Error(res.statusText)
    data = await res.json()
    lastSync = Date.now()
  } catch {
    by('sync').textContent = 'Reconnecting'
    tick()
    if (!data) by('message').textContent = 'Unable to reach the dashboard. Retrying…'
    return
  } finally {
    inFlight = false
  }
  by('sync').textContent = ''
  render()
}

document.addEventListener('visibilitychange', load)
load()
setInterval(load, 5000)
setInterval(tick, 1000)
