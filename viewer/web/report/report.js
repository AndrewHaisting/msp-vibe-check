import { bridge } from './bridge.js'

const $ = selector => document.querySelector(selector)
document.documentElement.classList.toggle('marks', new URLSearchParams(location.search).get('art') === 'marks')
const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue
    entry.target.classList.add('in-view')
    reveal.unobserve(entry.target)
  }
})
document.querySelectorAll('main h2, #guide').forEach(node => reveal.observe(node))

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
function enter(node, direction = 0) {
  if (reducedMotion.matches) return
  node.getAnimations().find(a => a.id === 'enter')?.cancel()
  node.animate([
    { opacity: .28, transform: 'translate(' + direction * 12 + 'px, ' + (direction ? 0 : 6) + 'px)' },
    { opacity: 1, transform: 'none' }
  ], { id: 'enter', duration: 280, easing: 'cubic-bezier(.2,.72,.24,1)' })
}

const range = $('.compare input')
function split() {
  $('.compare').style.setProperty('--split', range.value + '%')
  $('.compare span').hidden = range.valueAsNumber < 20
  $('.compare span + span').hidden = range.valueAsNumber > 80
}
range.oninput = split
split()
const lighting = $('.compare .toolbar')
for (const tools of document.querySelectorAll('.viewport .tools')) {
  tools.prepend($('#zoom-controls').content.cloneNode(true))
  tools.append(lighting.cloneNode(true))
}
for (const button of lighting.querySelectorAll('button')) {
  button.onclick = () => {
    const light = button.dataset.light
    for (const item of button.parentElement.children) item.setAttribute('aria-pressed', item === button)
    $('#before').src = 'frames/before-river-' + light + '.webp'
    $('#after').src = 'frames/matched-river-' + light + '.webp'
  }
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('[data-close]').onclick = () => dialog.close()
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
}
// Closing a tall row can move the newly opened summary above the viewport.
for (const note of document.querySelectorAll('.prompt-notes details')) {
  note.ontoggle = () => {
    if (note.open && note.getBoundingClientRect().top < 0) note.scrollIntoView({ block: 'start' })
  }
}

const promptDialog = $('#prompt')
const copyStatus = $('#copy-status')
let copyTimeout
async function promptText() {
  const response = await fetch($('#prompt [download]').href)
  if (!response.ok) throw Error('Prompt unavailable')
  return new Blob([await response.text()], { type: 'text/plain' })
}
$('#copy-prompt').onclick = async () => {
  try {
    // Start the clipboard write during the click, even while the Markdown loads.
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': promptText() })])
    copyStatus.textContent = 'Prompt copied'
  } catch {
    copyStatus.textContent = 'Copy failed. Try downloading the prompt.'
  }
  clearTimeout(copyTimeout)
  copyTimeout = setTimeout(() => { copyStatus.textContent = '' }, 3000)
}
const markdown = $('.markdown')
promptDialog.onclose = () => { copyStatus.textContent = '' }

function showPassage(target) {
  const inset = target.tagName === 'H2' ? 20 : Math.max(16, (markdown.clientHeight - target.offsetHeight) / 2)
  markdown.scrollTop = target.offsetTop - inset
}

function openPrompt(link) {
  for (const block of markdown.querySelectorAll('.highlight')) block.classList.remove('highlight')
  promptDialog.showModal()
  markdown.scrollTop = 0
  if (!link.hasAttribute('data-passage')) return

  const passage = link.dataset.passage || link.textContent
  if (link.hasAttribute('data-headings')) {
    // The investigation list runs from the sign through the end of the prompt.
    const headings = [...markdown.querySelectorAll('h2')]
    const start = headings.findIndex(heading => heading.textContent === passage)
    if (start < 0) return
    for (const heading of headings.slice(start)) heading.classList.add('highlight')
    showPassage(headings[start])
    return
  }

  // Match the rendered block so Markdown emphasis and list numbering don't split a quote.
  const target = [...markdown.children].find(block => block.textContent.includes(passage))
  if (!target) return
  target.classList.add('highlight')
  showPassage(target)
}

for (const link of document.querySelectorAll('[data-prompt], [data-passage]')) {
  link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    openPrompt(link)
  }
}

// Warm up the inspector near the studies and share one canvas between models.
let inspectModel, closeModel
function showModel() {
  closeModel?.()
  closeModel = null
  const item = $('.object:not([hidden])')
  if (!item || !inspectModel) return
  try {
    closeModel = inspectModel(item)
  } catch (error) {
    // The poster remains visible when WebGL is unavailable.
    console.warn(error)
  }
}
const studies = new IntersectionObserver(async entries => {
  if (!entries.some(entry => entry.isIntersecting)) return
  studies.disconnect()
  try {
    const inspector = await import('./inspect.js')
    inspectModel = inspector.inspectModel
    showModel()
  } catch (error) {
    console.warn(error)
  }
}, { rootMargin: '300px 0px' })
studies.observe($('#research'))

const topics = document.querySelectorAll('.topics button')
for (const button of topics) {
  button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') return
    const previous = $('.topics [aria-pressed=true]')
    for (const topic of topics) {
      topic.setAttribute('aria-pressed', topic === button)
      document.getElementById(topic.getAttribute('aria-controls')).hidden = topic !== button
    }
    showModel()
    enter(document.getElementById(button.getAttribute('aria-controls')),
      Math.sign([...topics].indexOf(button) - [...topics].indexOf(previous)))
  }
}

function element(tag, text) {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}
function image(frame) {
  const img = new Image()
  img.loading = 'lazy'
  img.src = 'frames/' + frame.file
  img.alt = frame.caption
  return img
}
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' })
const finder = $('#finder'), search = $('#search'), chapter = $('#chapter'), hour = $('#hour')
const zoom = $('#zoom')
let entries, selected, updateBridge

// These trials, diagnostics, camera angles and motion samples need their
// original labels. The other pairs show a change to the scene or controls.
const observations = new Set([
  'first-walk', 'clip', 'pale', 'old-eye', 'hood', 'joint', 'soft-water', 'control', 'night-heat',
  'railing-clip', 'amber-channel', 'gap-light', 'rim-unlit', 'fit-split', 'grove-profile', 'grove-overbright',
  'blades-large', 'sprig-distance', 'leaf-layer-map', 'water-split-rays', 'bend-dense', 'drift-dense',
  'tower-reflect-wide', 'water-track-a', 'deck-original-contrast', 'deck-overfill', 'deck-before-light',
  'deck-early-light', 'deck-off-axis',
])
const pairNames = {
  'sign': ['Day', 'Night'],
  'handrail': ['Rail finish', 'Camera'],
  'bounce': ['Bounce', 'Lamps'],
  'island-arches': ['Arches', 'Bank'],
  'crowning': ['Towers', 'Details'],
  'suspension': ['Cables', 'Framing'],
  'measure': ['Test', 'Motion'],
  'window-depth': ['Windows', 'Railing'],
  'stair-light': ['Sources', 'Sampling'],
  'shore-flow': ['Shore', 'Wind'],
  'amber-return': ['Reflection', 'Stairs'],
  'sun-angle': ['Bridge', 'Sign'],
  'sun-speckle': ['Steel', 'Motion'],
  'cap-motion': ['Folds', 'Motion'],
  'cap-alignment': ['Shape', 'Detail'],
  'portrait': ['Phone', 'Tablet'],
  'socket-rows': ['Sign', 'Letters'],
  'tube-diffusion': ['Rim', 'Bulbs'],
  'lamp-angle': ['Rail', 'Road'],
  'deck-light': ['Deck', 'Leaves'],
  'anchored-glare': ['Glare', 'Lamp'],
  'uneven-output': ['Bulbs', 'Sign'],
  'sheet-wear': ['Glaze', 'Runoff'],
  'distant-tubes': ['Monogram', 'Bridge'],
  'branch-competition': ['School', 'Bank'],
  'sprig-depth': ['Diagnostic', 'Walk'],
}

function gallery(note) {
  const frames = note.frames.map((frame, i) => {
    const [label, text] = frame.caption.split(' · ')
    const first = note.frames[i - i % 2].file.slice('journal-'.length, -'.webp'.length)
    const stage = observations.has(first) || !note.frames[i - i % 2 + 1] ? label : i % 2 ? 'After' : 'Before'
    return { ...frame, stage, detail: stage === label ? text : frame.caption }
  })
  const box = element('div')
  const pairs = element('div')
  const images = element('div')
  box.className = 'gallery'
  pairs.className = 'pairs'
  images.className = 'images'
  let current
  function enlarge(index) {
    const frame = frames[index]
    if (!frame) return
    current = index
    $('#image-title').textContent = frame.stage + ' · ' + (index + 1) + ' of ' + frames.length
    $('#zoom img').src = 'frames/' + frame.file
    $('#zoom img').alt = frame.caption
    $('#zoom p').textContent = frame.detail
    $('#back').disabled = index === 0
    $('#forward').disabled = index === frames.length - 1
    if (!zoom.open) zoom.showModal()
    else enter($('#zoom img'))
  }
  $('#back').onclick = () => enlarge(current - 1)
  $('#forward').onclick = () => enlarge(current + 1)
  zoom.onkeydown = e => {
    if (e.key === 'ArrowLeft') enlarge(current - 1)
    if (e.key === 'ArrowRight') enlarge(current + 1)
  }
  let visiblePair
  function show(pair) {
    if (visiblePair === pair) return
    if (visiblePair != null) enter(images, Math.sign(pair - visiblePair))
    visiblePair = pair
    Array.from(pairs.children).forEach((button, i) => button.setAttribute('aria-pressed', pair === i))
    // Keep tall phone captures together even when wide comparisons stack.
    images.classList.toggle('phones', pair === 0 && ['canvas-width', 'pinch', 'portrait', 'inspect'].includes(note.id))
    images.replaceChildren()
    frames.slice(pair * 2, pair * 2 + 2).forEach((frame, i) => {
      const figure = element('figure')
      const button = element('button')
      button.setAttribute('aria-label', 'Enlarge ' + frame.stage + ' · ' + frame.detail)
      button.append(image(frame))
      button.onclick = () => enlarge(pair * 2 + i)
      const caption = element('figcaption')
      caption.append(element('b', frame.stage), ' ', frame.detail)
      figure.append(button, caption)
      images.append(figure)
    })
  }
  if (frames.length > 2) {
    pairs.classList.add('group')
    pairs.setAttribute('role', 'group')
    pairs.setAttribute('aria-label', 'Screenshot comparison')
    pairNames[note.id].forEach((name, i) => {
      const button = element('button', name)
      button.onclick = () => show(i)
      pairs.append(button)
    })
    box.append(pairs)
  }
  box.append(images)
  show(['suspension', 'sprig-depth'].includes(note.id) ? 1 : 0)
  return box
}

// In these entries the third answer describes the change itself. Keep it
// beside the result so the reader can see what actually fixed the problem.
const fixInTrial = new Set([
  'sign', 'framing', 'sky', 'edge', 'crowns', 'reach', 'stands', 'roofline', 'handrail', 'frames',
  'island-arches', 'crowning', 'suspension', 'beyond', 'footlights', 'mirror', 'sky-codec', 'pinch',
  'crown-sightlines', 'drifting-groups', 'recovery-layers', 'recovery-sign',
])
// Measurements and rejected experiments don't claim a successful fix.
const findings = new Set([
  'baseline', 'motion', 'measure', 'leaf-edges', 'folded-sprays', 'river-dark-strip',
  'river-small-flecks', 'frozen-flow', 'river-composite', 'bay-contrast', 'steel-night-control',
])

function identity(note) {
  const meta = element('div')
  meta.className = 'metadata'
  const number = element('b', 'Decision ' + (note.index + 1))
  number.append(element('span', ' of ' + entries.length))
  const time = element('time', note.stamp)
  time.dateTime = note.time
  meta.append(number, time)
  return meta
}

function render(note) {
  const article = $('article')
  const [problem, evidence, experiment, outcome] = note.answers
  const explanation = element('div')
  explanation.className = 'explanation'
  const lead = element('div')
  lead.className = 'decision'
  const headline = element('h3', problem)
  headline.id = 'problem'
  const label = element('span', ['river-composite', 'steel-night-control'].includes(note.id)
    ? 'What Astra checked' : 'The problem Astra found')
  label.className = 'label'
  headline.prepend(label, ' ')
  const evidenceText = element('p', evidence)
  if (note.id === 'branch-competition') {
    const guide = element('a', 'Minnesota DNR’s guide to floodplain forests')
    guide.href = 'https://www.dnr.state.mn.us/rys/pg/floodplainforest.html'
    evidenceText.append(' The ', guide, ' helped Astra choose a mix of tall, spreading and trailing trees.')
  }
  lead.append(headline, evidenceText)

  const solution = element('div')
  solution.className = 'solution'
  const heading = element('h4', findings.has(note.id) ? 'What Astra found' : 'The solution')
  heading.className = 'label'
  const summary = element('div')
  summary.className = 'solution-heading'
  summary.append(heading)
  if (note.sha) {
    const live = element('a', 'View ' + note.hash + ' in 3D ↗')
    live.href = '../?history#' + note.sha
    live.target = '_blank'
    live.rel = 'noopener'
    summary.append(live)
  }
  const combined = fixInTrial.has(note.id)
  solution.append(summary, element('p', combined ? experiment + ' ' + outcome : outcome))
  explanation.append(lead, solution)

  article.dataset.id = note.id
  article.replaceChildren(identity(note), explanation)
  if (note.frames.length) article.append(gallery(note))

  const notes = element('div')
  notes.className = 'notes'
  if (!combined) {
    const trial = element('details')
    trial.append(element('summary', 'What Astra tried'), element('p', experiment))
    notes.append(trial)
  }
  const related = entries.filter(other => note.sha && other.sha === note.sha && other !== note)
  if (related.length) {
    const more = element('details')
    more.className = 'related'
    more.append(element('summary', 'Other decisions from this commit (' + related.length + ')'))
    for (const other of related) {
      const link = element('a', 'Decision ' + (other.index + 1) + ' · ' + other.title)
      link.href = '#' + other.id
      more.append(link)
    }
    notes.append(more)
  }
  if (notes.childElementCount) article.append(notes)
}

function select(note, preserveURL = false) {
  if (!preserveURL && location.hash !== '#' + note.id) history.replaceState(null, '', '#' + note.id)
  $('#status').hidden = true
  if (note === selected) return
  const previous = selected
  selected = note
  updateBridge(note)
  render(note)
  if (previous) enter($('article'), Math.sign(note.index - previous.index))
}

function jump(note) {
  select(note)
  if ($('article h3').getBoundingClientRect().bottom > innerHeight) {
    $('.timeline').scrollIntoView({ block: 'start' })
  }
}

function filter() {
  const query = search.value.trim().toLowerCase()
  const list = $('#results')
  list.replaceChildren()
  for (const note of entries) {
    if (hour.value && note.hour !== Number(hour.value)) continue
    if (chapter.value && chapter.value !== note.chapter) continue
    if (![note.sha, note.stamp, note.title, note.chapter, ...note.answers].join(' ').toLowerCase().includes(query)) continue
    const button = element('button')
    button.append(element('time', note.stamp), element('span', note.answers[0]))
    button.setAttribute('aria-current', note === selected)
    button.onclick = () => {
      finder.close()
      jump(note)
    }
    list.append(button)
  }
  if (!list.children.length) list.append(element('p', 'No matching decisions.'))
  list.scrollTop = 0
}

function browse() {
  search.value = chapter.value = hour.value = ''
  filter()
  finder.showModal()
  $('#results [aria-current=true]')?.scrollIntoView({ block: 'nearest' })
}

function navigate() {
  const id = location.hash.slice(1)
  const sha = /^(?:commit|why)-([a-f0-9]{40})$/.exec(id)?.[1]
  const note = entries.find(n => sha ? n.sha === sha : n.id === id)
  // Keep incoming URLs, including the bare landing page, intact until interaction.
  select(note || selected || entries.find(n => n.id === 'frames'), true)
  if (sha && !note) {
    $('#status').hidden = false
    $('#status').textContent = 'No decision was recorded for ' + sha.slice(0, 7) + '. Browse the night below.'
  }
  if (note) $('article').scrollIntoView()
  else if (sha || id === 'journal') $('#journal').scrollIntoView()
}

// Group the journal by subject here, keeping its chronological chapters intact.
const bySubject = {
  sign: ['sign', 'cap-motion', 'cap-alignment', 'monogram', 'socket-rows', 'twin-contours',
    'lit-enamel', 'tube-diffusion', 'clear-posts', 'frosted-bulbs', 'socket-sun', 'uneven-output',
    'panel-pitch', 'casting-tubes', 'sheet-wear', 'distant-tubes', 'daytime-diffusion'],
  bridge: ['handrail', 'frames', 'bounce', 'island-arches', 'crowning', 'suspension', 'beyond',
    'footlights', 'fascia', 'stair-light', 'lamp-angle', 'deck-light', 'anchored-glare'],
  river: ['motion', 'edge', 'reach', 'mirror', 'packets', 'shore-flow', 'river-dark-strip', 'sun-angle-river',
    'river-small-flecks', 'drifting-groups', 'frozen-flow', 'day-lobe', 'flow-fit', 'river-composite'],
  trees: ['crowns', 'stands', 'amber-return', 'crown-sightlines', 'branch-competition',
    'lower-tube-clearance', 'leaf-edges', 'branch-storage', 'canopy-elbows', 'dry-shoots',
    'folded-sprays', 'separate-leaves', 'sightline-detail', 'leaf-pivots', 'sprig-depth'],
  skyline: ['roofline', 'space', 'window-depth'],
  sun: ['sky', 'sky-codec', 'sun-angle', 'sun-speckle', 'bay-contrast', 'directed-steel',
    'wind-on-steel', 'wave-footprint', 'steel-night-control'],
  camera: ['baseline', 'framing', 'measure', 'canvas-width', 'thumb-targets', 'pinch',
    'portrait', 'turn-zoom', 'first-touch', 'equality', 'inspect', 'chapter-visibility',
    'comparison-rotate', 'frame-detail', 'interrupted-view', 'recovery-layers', 'recovery-sign',
    'recovery-samples', 'hidden-focus'],
}

function linkStudies() {
  const labels = { trees: 'tree', sun: 'lighting' }
  for (const [subject, ids] of Object.entries(bySubject)) {
    const study = $('#' + subject + '-study')
    const moment = study.querySelector('.moment')
    const list = element('div')
    list.id = subject + '-decisions'
    list.className = 'decisions'
    list.hidden = true
    for (const note of entries.filter(note => ids.includes(note.id))) {
      const link = element('a')
      link.href = '#' + note.id
      if (link.hash === moment.hash) {
        const time = element('time', note.stamp)
        time.dateTime = note.time
        moment.replaceChildren(time, ' Decision ' + (note.index + 1) + ' ↗')
      }
      link.append(element('span', String(note.index + 1).padStart(2, '0')), note.answers[0])
      list.append(link)
    }
    const topic = (labels[subject] || subject) + ' decisions'
    const label = 'All ' + list.childElementCount + ' ' + topic
    const toggle = element('button', label)
    toggle.setAttribute('aria-controls', list.id)
    toggle.setAttribute('aria-expanded', 'false')
    toggle.onclick = () => {
      list.hidden = !list.hidden
      toggle.setAttribute('aria-expanded', !list.hidden)
      toggle.textContent = list.hidden ? label : 'Hide ' + topic
    }
    moment.after(toggle)
    study.append(list)
  }
}

function setup(notes, commits) {
  entries = notes
  entries.forEach((note, index) => {
    note.index = index
    note.stamp = clock.format(new Date(note.time))
    if (note.hash) note.sha = commits.find(c => c.sha.startsWith(note.hash))?.sha
  })
  linkStudies()
  $('.live').href = '../#' + commits.at(-1).sha
  $('#reader').hidden = false
  updateBridge = bridge(notes, jump)
  for (const name of new Set(entries.map(n => n.chapter))) chapter.add(new Option(name, name))
  for (const i of new Set(entries.map(n => n.hour))) {
    const first = entries.find(n => n.hour === i)
    hour.add(new Option(first.stamp.replace(/:\d\d/, ''), i))
  }
  $('#find').disabled = false
  $('#find').onclick = browse
  chapter.onchange = hour.onchange = search.oninput = filter
  search.onkeydown = event => {
    if (event.key === 'Enter') {
      event.preventDefault()
      $('#results button')?.click()
    }
  }
  window.addEventListener('hashchange', navigate)
  navigate()
}
try {
  const [notes, data] = await Promise.all(['notes.json', '../history.json'].map(async path => (await fetch(path)).json()))
  setup(notes, data.commits)
} catch (error) {
  $('#status').hidden = false
  $('#status').textContent = 'The decisions could not load. Refresh to retry.'
  console.error(error)
}
