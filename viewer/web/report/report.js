import { bridge } from './bridge.js'

const $ = selector => document.querySelector(selector)
const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue
    entry.target.classList.add('in-view')
    reveal.unobserve(entry.target)
  }
})
document.querySelectorAll('main h2, #guide').forEach(node => reveal.observe(node))

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

// Animate the live content in reading order. Leave the tab strip, timeline
// and surrounding page in place, even when the new panel has a different height.
function enterContent(panel, selector) {
  if (reducedMotion.matches) return
  const pieces = [...panel.querySelectorAll(selector)].map(node => {
    for (const animation of node.getAnimations()) {
      if (animation.id === 'panel-enter') animation.cancel()
    }
    return { node, rect: node.getBoundingClientRect() }
  }).filter(({ rect }) => rect.height && rect.bottom > 0 && rect.top < innerHeight)
    .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left)

  pieces.forEach(({ node }, index) => {
    if (node.matches('.study figcaption')) {
      node.animate({ opacity: [0, 1] }, { id: 'panel-enter', duration: 180, easing: 'ease-out' })
      return
    }
    // Keep large images visible while the text rises into focus.
    const media = node.matches('.viewport, .study-frame, .images')
    node.animate([
      { transform: 'translateY(18px)', opacity: media ? .65 : .18, filter: media ? 'none' : 'blur(3px)' },
      { transform: 'none', opacity: 1, filter: 'none' },
    ], {
      id: 'panel-enter', duration: 320, delay: Math.min(index * 22, 154),
      easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards',
    })
  })
}

// Keep the current panel painted while the next images decode. A slow
// download cannot stall the text or undo a more recent selection.
function panelSwitch() {
  let revision = 0
  return async (images, update, animate = true) => {
    const request = ++revision
    if (animate && !reducedMotion.matches && images.length) {
      const ready = images.map(img => {
        img.loading = 'eager'
        return img.decode()
      })
      await Promise.race([Promise.allSettled(ready), new Promise(resolve => setTimeout(resolve, 250))])
    }
    if (request === revision) update()
  }
}
const switchStudy = panelSwitch()
const switchDecision = panelSwitch()

const range = $('.compare input')
function split() {
  $('.compare').style.setProperty('--split', range.value + '%')
  $('.compare span').hidden = range.valueAsNumber < 20
  $('.compare span + span').hidden = range.valueAsNumber > 80
}
const live = $('.live')
function hintViewer() {
  if (!reducedMotion.matches) live.classList.add('hint')
}
live.onanimationend = () => live.classList.remove('hint')
range.oninput = split
range.onchange = hintViewer
split()
const lighting = $('.compare .toolbar')
for (const tools of document.querySelectorAll('.viewport .tools')) {
  tools.prepend($('#zoom-controls').content.cloneNode(true))
  tools.append(lighting.cloneNode(true))
}
for (const button of lighting.querySelectorAll('button')) {
  button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') return
    hintViewer()
    const light = button.dataset.light
    for (const item of button.parentElement.children) item.setAttribute('aria-pressed', item === button)
    for (const img of document.querySelectorAll('.compare img')) {
      const name = (img.id === 'before' ? 'before' : 'matched') + '-river-' + light + '.webp'
      img.previousElementSibling.srcset = 'frames/mobile-' + name
      img.src = 'frames/' + name
    }
  }
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('[data-close]').onclick = () => dialog.close()
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
}
// Handle only the two return links. Direct decision links keep their instant placement.
for (const link of document.querySelectorAll('.return, footer a[href="#"]')) {
  link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const journal = link.hash === '#journal'
    if (location.hash !== link.hash) history.pushState(null, '', link.hash || location.pathname + location.search)
    const destination = journal ? $('#journal') : document.documentElement
    const control = journal ? $('#bridge') : live
    control.focus({ preventScroll: true })
    destination.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' })
  }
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
let inspectModel, closeModel, nearModels
async function showModel() {
  closeModel?.()
  closeModel = null
  const item = $('.object:not([hidden])')
  if (!item || !inspectModel || !nearModels) return
  const wanted = () => nearModels && !item.hidden && !item.querySelector('.viewport').hidden
  if (!wanted()) return
  try {
    const stop = await inspectModel(item, wanted)
    if (stop) closeModel = stop
  } catch (error) {
    // The poster remains visible when WebGL is unavailable.
    console.warn(error)
  }
}
// The first WebGL render can take a few hundred milliseconds. A disclosure
// can bring the model into range, or start moving while its module loads.
async function waitForPrompt() {
  const notes = $('.prompt-notes')
  for (;;) {
    const moving = notes.getAnimations({ subtree: true }).filter(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity)
    if (!moving.length) return
    await Promise.allSettled(moving.map(a => a.finished))
    await new Promise(requestAnimationFrame)
  }
}

// Start the module near the model, not at the top of the report. Leave
// the stills usable if the reader scrolls past while it downloads.
const studies = new IntersectionObserver(async ([entry]) => {
  nearModels = entry.isIntersecting
  if (!nearModels || closeModel) return
  try {
    await waitForPrompt()
    const inspector = await import('./inspect.js')
    await waitForPrompt()
    inspectModel = inspector.inspectModel
    if (!closeModel) showModel()
  } catch (error) {
    console.warn(error)
  }
}, { rootMargin: '300px 0px' })
studies.observe($('#research'))

// The same views and references work with the stills while WebGL loads.
const bridgeStudy = $('#bridge-study')
const bridgeViews = bridgeStudy.querySelectorAll('[data-view]')
const bridgePoster = bridgeStudy.querySelector('.poster')
const bridgeAlt = {
  home: bridgePoster.alt,
  decks: 'A tower visible through the slot between two sets of bolted cross braces.',
  clamp: 'A lamp mounted on the clamp above two hangers on a wrapped cable.',
  rail: 'Heart-shaped curls of flat iron along the pedestrian railing.',
}
for (const button of bridgeViews) {
  button.onclick = () => {
    const selected = document.getElementById(button.getAttribute('aria-controls'))
    const changed = selected.hidden
    for (const view of bridgeViews) view.setAttribute('aria-pressed', view === button)
    for (const note of bridgeStudy.querySelectorAll('[data-decision]')) note.hidden = note !== selected
    if (changed && !bridgeStudy.hidden) enterContent(selected, 'h3, p')
    if (bridgePoster.src !== button.querySelector('img').src) bridgePoster.src = button.querySelector('img').src
    bridgePoster.alt = bridgeAlt[button.dataset.view]
    const moment = bridgeStudy.querySelector('.moment')
    moment.href = '#' + selected.dataset.decision
    if (entries) labelMoment(moment, entries.find(note => note.id === selected.dataset.decision))
  }
}

// Create only the selected pair. The small thumbnail strip is independent
// of the full journal frames, including when a reader skips between topics.
function prepareStudy(study) {
  if (study.querySelector('.study-frame')) return
  const figure = study.querySelector('figure')
  const frame = $('#study-frame').content.firstElementChild.cloneNode(true)
  figure.prepend(frame)
  const [after, before] = frame.querySelectorAll('img')
  const [left, right] = frame.querySelectorAll('span')
  const slider = frame.querySelector('input')
  const tools = study.querySelector('.frame-tools')
  const modes = tools.querySelectorAll('[role=group]')
  const viewport = study.querySelector('.viewport')
  const caption = study.querySelector('figcaption')
  const moment = study.querySelector('.moment')
  let story

  function setDecision(id) {
    moment.href = '#' + id
    if (entries) labelMoment(moment, entries.find(note => note.id === id))
  }

  const views = study.querySelectorAll('.study-views button')
  const credit = study.querySelector('.photo-credit')
  let active

  function placeSlider() {
    const value = slider.valueAsNumber
    active.dataset.split = value
    frame.style.setProperty('--split', value + '%')
    slider.setAttribute('aria-valuetext', value + '% ' + left.textContent + ', ' + (100 - value) + '% ' + right.textContent)
    left.hidden = value < 24
    right.hidden = value > 76
  }
  slider.oninput = placeSlider

  function load(img, name) {
    const file = 'journal-' + name + '.webp'
    const source = name === 'photo' ? 'night-reference.webp' : 'frames/' + file
    if (img.getAttribute('src') !== source) img.src = source
    const capture = entries?.flatMap(note => note.frames).find(item => item.file === file)
    img.alt = capture?.caption || active.dataset.caption
  }

  function show(button) {
    const changed = active && active !== button
    active = button
    const mode = button.parentElement
    for (const option of mode.children) option.setAttribute('aria-pressed', option === button)
    const data = button.dataset
    frame.dataset.frame = data.frame
    frame.dataset.crop = data.crop || ''
    load(after, data.frame)
    if (credit) credit.hidden = data.frame !== 'photo'
    caption.textContent = data.caption
    if (changed) enterContent(figure, 'figcaption')
    setDecision(data.note || story.dataset.decision)
    slider.hidden = !data.before
    if (!data.before) {
      before.removeAttribute('src')
      return
    }
    load(before, data.before)
    const [first, second] = (data.labels || 'Before,After').split(',')
    left.textContent = first
    right.textContent = second
    slider.setAttribute('aria-label', mode.getAttribute('aria-label') + ' · ' + button.textContent + ' comparison')
    slider.value = data.split
    placeSlider()
  }

  for (const mode of modes) {
    for (const button of mode.children) button.onclick = () => show(button)
  }
  views.forEach((button, index) => {
    button.onclick = () => {
      for (const view of views) view.setAttribute('aria-pressed', view === button)
      const previous = story
      story = document.getElementById(button.getAttribute('aria-controls'))
      for (const item of study.querySelectorAll('[data-decision]')) item.hidden = item !== story
      if (previous && previous !== story) enterContent(story, 'h3, p')
      if (viewport) {
        const model = button.hasAttribute('data-model-view')
        frame.hidden = tools.hidden = caption.hidden = model
        if (viewport.hidden === model) {
          viewport.hidden = !model
          showModel()
        }
        if (model) return setDecision(story.dataset.decision)
      }
      // The full model has no comparison controls.
      const group = modes[viewport ? index - 1 : index]
      for (const mode of modes) mode.hidden = mode !== group
      show(group.querySelector('[aria-pressed=true]'))
    }
  })
  views[0].click()

  const zoom = $('#study-zoom')
  study.querySelector('.enlarge').onclick = () => {
    // Move the actual slider into the dialog so position and focus survive.
    figure.style.paddingTop = frame.offsetHeight + 'px'
    zoom.append(frame)
    zoom.onclose = () => {
      figure.prepend(frame)
      figure.style.paddingTop = ''
    }
    zoom.showModal()
  }
}

const topics = [...document.querySelectorAll('.topics button')]
const underline = document.createElement('span')
underline.className = 'underline'
$('.topics [aria-pressed=true]').append(underline)
for (const button of topics) {
  button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') return
    const next = document.getElementById(button.getAttribute('aria-controls'))
    const from = underline.getBoundingClientRect()
    for (const animation of underline.getAnimations()) animation.cancel()
    for (const topic of topics) {
      topic.setAttribute('aria-pressed', topic === button)
    }
    button.append(underline)
    if (!reducedMotion.matches) {
      const to = underline.getBoundingClientRect()
      // On phones the tabs wrap. Don't drag a line across the other labels.
      const start = Math.abs(to.top - from.top) < 1
        ? { transform: `translateX(${from.left - to.left}px) scaleX(${from.width / to.width})` }
        : { opacity: 0 }
      underline.animate([start, { transform: 'none', opacity: 1 }], {
        duration: 230, easing: 'cubic-bezier(.24,.78,.24,1)',
      })
    }
    if (next.classList.contains('study')) prepareStudy(next)
    const images = next.querySelectorAll('img[src]:not(.bridge-views img, .study-frame[hidden] img, .viewport[hidden] img)')
    switchStudy([...images], () => {
      if (!next.hidden) return
      $('.research [id$="-study"]:not([hidden])').hidden = true
      if (next === bridgeStudy) bridgeViews[0].click()
      next.hidden = false
      enterContent(next, '.viewport, .study-frame, figcaption, [data-decision]:not([hidden]) > :is(h3, p), .study-links')
      showModel()
    })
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

function initialPair(note) {
  return ['suspension', 'sprig-depth'].includes(note.id) ? 1 : 0
}

function gallery(note, captures) {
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
    else if (!reducedMotion.matches) $('#zoom img').animate({ opacity: [.35, 1] }, 160)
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
    // A second click can arrive before the first replacement has decoded.
    const previous = [...images.querySelectorAll('button')].map(button =>
      button.querySelector('.outgoing') || button.firstElementChild)
    visiblePair = pair
    Array.from(pairs.children).forEach((button, i) => button.setAttribute('aria-pressed', pair === i))
    // Keep tall phone captures together even when wide comparisons stack.
    images.classList.toggle('phones', pair === 0 && ['canvas-width', 'pinch', 'portrait', 'inspect'].includes(note.id))
    images.replaceChildren()
    frames.slice(pair * 2, pair * 2 + 2).forEach((frame, i) => {
      const figure = element('figure')
      const button = element('button')
      button.setAttribute('aria-label', 'Enlarge ' + frame.stage + ' · ' + frame.detail)
      const next = previous.length ? image(frame) : captures[i]
      button.append(next)
      // Hold the last capture until its replacement has pixels to display.
      const old = previous[i]
      if (old?.naturalWidth) {
        for (const fade of old.getAnimations()) fade.cancel()
        old.alt = ''
        old.className = 'outgoing'
        button.append(old)
        next.loading = 'eager'
        next.decode().then(() => {
          if (old.parentElement !== button) return
          if (reducedMotion.matches || !button.isConnected) return old.remove()
          const fade = old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' })
          fade.onfinish = () => {
            if (old.parentElement === button) old.remove()
          }
        }, () => {
          if (old.parentElement === button) old.remove()
        })
      }
      button.onclick = () => enlarge(pair * 2 + i)
      const caption = element('figcaption')
      caption.append(element('b', frame.stage), ' ', frame.detail)
      figure.append(button, caption)
      images.append(figure)
    })
    if (previous.length) enterContent(images, 'figcaption')
  }
  if (frames.length > 2) {
    pairs.classList.add('switch')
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
  show(initialPair(note))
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

function render(note, captures) {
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
  const combined = fixInTrial.has(note.id)
  solution.append(heading, element('p', combined ? experiment + ' ' + outcome : outcome))
  explanation.append(lead, solution)

  article.dataset.id = note.id
  article.replaceChildren(identity(note), explanation)
  if (note.frames.length) article.append(gallery(note, captures))

  if (note.commit) {
    const row = element('div')
    row.className = 'commit-row'
    const hash = element('code', note.hash || note.relatedHash)
    const label = element('span', note.hash ? 'Commit ' : 'Related commit ')
    label.append(hash)
    const subject = note.commit.subject.replace(/^\w+(?:\([^)]+\))?!?:\s+/, '')
    const link = element('a', 'View in 3D ↗')
    link.href = '../?history#' + note.commit.sha
    link.target = '_blank'
    link.rel = 'noopener'
    row.append(label, element('span', subject), link)
    article.append(row)
  }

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
  if (note === selected && !preserveURL) return
  const animate = !preserveURL && Boolean(selected)
  selected = note
  updateBridge(note)
  const start = initialPair(note) * 2
  const captures = note.frames.slice(start, start + 2).map(image)
  switchDecision(captures, () => {
    const article = $('article')
    if (article.dataset.id === note.id) return
    render(note, captures)
    if (animate) enterContent(article, '.metadata, .decision, .solution, .images, .commit-row, .notes')
  }, animate)
}

function jump(note) {
  select(note)
  if ($('article').getBoundingClientRect().top > innerHeight - 100) {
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
    if (![note.commit?.sha, note.commit?.subject, note.stamp, note.title, note.chapter, ...note.answers].join(' ').toLowerCase().includes(query)) continue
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
  sun: ['footlights', 'crowning', 'sky', 'sky-codec', 'sun-angle', 'sun-speckle', 'bay-contrast', 'directed-steel',
    'wind-on-steel', 'wave-footprint', 'steel-night-control'],
}

function labelMoment(moment, note) {
  const time = element('time', note.stamp)
  time.dateTime = note.time
  moment.replaceChildren(time, ' Decision ' + (note.index + 1) + ' ↗')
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
      if (link.hash === moment.hash) labelMoment(moment, note)
      link.target = '_blank'
      link.rel = 'noopener'
      link.append(element('span', String(note.index + 1).padStart(2, '0')), note.answers[0])
      list.append(link)
    }
    const topic = (labels[subject] || subject) + ' decisions'
    const label = 'All ' + list.childElementCount + ' ' + topic
    const toggle = element('button', label)
    toggle.className = 'toggle'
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
    note.commit = commits.find(c => c.sha.startsWith(note.hash || note.relatedHash))
    if (note.hash) note.sha = note.commit?.sha
  })
  linkStudies()
  live.href = '../#' + commits[0].sha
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
