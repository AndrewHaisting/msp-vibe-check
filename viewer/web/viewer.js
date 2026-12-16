const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const params = new URLSearchParams(location.search)
const report = $('#report').href
const stage = $('#stage')
const list = $('#list')
const query = $('#query')
const dock = $('#controls')
const fullHistory = $('#full-history')
const mobile = matchMedia('(pointer: coarse), (max-width: 900px)')
let lastEndpoint = 'before'
const dates = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })
const times = new Intl.DateTimeFormat('en-US', { timeStyle: 'short' })
const views = ['close', 'river', 'underneath']
let decisions = {}
let commits = [], index = 0, view = 'river', light = 'afternoon'
let frame, spare, loading, launchTimer, pose, panel, refreshTimer, idleTimer, loadingTimer
let hover = false
const current = () => commits[index]
const scene = () => frame?.contentWindow?.riverViewer
const pressed = (el, value) => el.setAttribute('aria-pressed', String(value))

function notice(text, retry) {
  clearTimeout(loadingTimer)
  $('#notice').classList.toggle('unavailable', Boolean(current()?.unavailable))
  $('#notice').hidden = !text
  $('#notice span').textContent = text || ''
  $('#notice button').hidden = !retry
  $('#notice button').onclick = retry || null
}

function wake() {
  clearTimeout(idleTimer)
  document.body.classList.remove('idle')
  idleTimer = setTimeout(() => {
    if (!panel && !hover && !dock.querySelector(':focus-visible')) document.body.classList.add('idle')
  }, 3400)
}

function closePanel() {
  if (panel) {
    panel.hidden = true
    panel = null
    $('#chooser').setAttribute('aria-expanded', 'false')
    $('#settings').setAttribute('aria-expanded', 'false')
    if (frame && !frame.inert) frame.contentWindow.focus()
    else document.activeElement?.blur()
  }
  wake()
}

function showPanel(target) {
  const previous = panel
  closePanel()
  if (previous === target) return
  wake()
  if (target === $('#commits')) setHistory(true)
  panel = target
  panel.hidden = false
  const history = panel === $('#commits')
  $(history ? '#chooser' : '#settings').setAttribute('aria-expanded', 'true')
  if (history) {
    query.value = ''
    renderList()
    if (!matchMedia('(pointer: coarse)').matches) query.focus({ preventScroll: true })
  }
}

function setHistory(enabled) {
  fullHistory.checked = enabled
  $('#timeline').hidden = !enabled
  if (!enabled) select(lastEndpoint === 'before' ? 0 : commits.length - 1)
  preload()
}

function displayCommit(commit) {
  const match = /^(\w+(?:\([^)]+\))?!?):\s+(.+)$/.exec(commit.subject)
  if (!match) return { ...commit, headline: commit.subject, prefix: '' }
  const [, prefix, message] = match
  return { ...commit, prefix, headline: message[0].toUpperCase() + message.slice(1) }
}

function renderList() {
  const filter = query.value.trim().toLowerCase()
  list.replaceChildren()
  let lastDate, matches = 0
  for (let i = commits.length - 1; i >= 0; --i) {
    const commit = commits[i]
    if (filter && ![commit.sha, commit.subject, commit.body, commit.author || ''].some(s => s.toLowerCase().includes(filter))) continue
    const date = new Date(commit.time)
    const day = dates.format(date)
    if (i !== 0 && lastDate !== day) {
      const title = document.createElement('h3')
      title.textContent = 'Commits on ' + day
      list.append(title)
      lastDate = day
    }
    matches++
    const row = $('#entry').content.firstElementChild.cloneNode(true)
    row.dataset.sha = commit.sha
    row.setAttribute('aria-current', String(i === index))
    row.querySelector('.pick').onclick = () => select(i, true)
    row.querySelector('b').textContent = commit.headline
    const link = row.querySelector('.decision')
    const decision = decisions[commit.sha.slice(0, 7)]
    link.href = report + '#' + (decision || 'journal')
    const label = decision ? 'See why Astra did this' : 'Browse the journal'
    link.textContent = label + ' ↗'
    link.setAttribute('aria-label', label + ' — ' + commit.headline)
    if (i === 0) {
      row.querySelector('.pick span').remove()
      row.querySelector('.sha').remove()
      row.querySelector('.details').remove()
      list.append(row)
      continue
    }
    row.querySelector('.pick span').textContent = (commit.author ? commit.author + ' · ' : '') + times.format(date) +
      (commit.unavailable ? ' · Unavailable' : '')
    if (i === commits.length - 1) {
      const badge = document.createElement('strong')
      badge.className = 'final'
      badge.textContent = 'Final'
      row.querySelector('.pick span').prepend(badge, ' ')
    }
    if (commit.prefix) {
      const prefix = document.createElement('code')
      prefix.textContent = commit.prefix
      row.querySelector('.pick span').append(' · ', prefix)
    }
    const sha = row.querySelector('.sha')
    sha.textContent = commit.sha.slice(0, 7)
    sha.onclick = async () => {
      try {
        await navigator.clipboard.writeText(commit.sha)
        sha.textContent = 'Copied!'
        setTimeout(() => { sha.textContent = commit.sha.slice(0, 7) }, 1200)
      } catch {
        window.prompt('Copy commit hash', commit.sha)
      }
    }
    const body = row.querySelector('pre')
    const details = row.querySelector('.details')
    body.textContent = commit.body
    details.hidden = !commit.body
    details.onclick = () => {
      body.hidden = !body.hidden
      details.setAttribute('aria-expanded', String(!body.hidden))
    }
    list.append(row)
  }
  if (!matches) {
    const empty = document.createElement('h3')
    empty.textContent = 'No matching commits'
    list.append(empty)
  }
  $('#total').textContent = matches
  list.scrollTop = 0
  if (!filter) list.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' })
}

function updateChooser() {
  const commit = current()
  const first = index === 0
  const last = index === commits.length - 1
  $('#chooser .metadata').hidden = first
  $('#endpoint').hidden = !last
  $('#hash').textContent = commit.sha.slice(0, 7)
  $('#count').textContent = (index + 1) + ' of ' + commits.length
  $('#time').textContent = times.format(new Date(commit.time))
  $('#subject').textContent = commit.headline
  $('#chooser').title = commit.subject + '\nBrowse commits (C)'
  $('#prev').disabled = first
  $('#next').disabled = last
}

function updateDock() {
  const commit = current()
  const first = index === 0
  const last = index === commits.length - 1
  if (first || last) lastEndpoint = last ? 'after' : 'before'
  pressed($('#before'), first && !last)
  pressed($('#after'), last)
  updateChooser()
  if (panel === $('#commits')) {
    for (const row of $$('.entry')) row.setAttribute('aria-current', String(row.dataset.sha === commit.sha))
  }
  for (const button of $$('[data-view]')) pressed(button, button.dataset.view === view)
  for (const button of $$('[data-light]')) pressed(button, button.dataset.light === light)
  document.title = commit.headline + ' · Astra Overnighter'
}

async function fetchHistory() {
  const response = await fetch('./history.json', { cache: 'no-store' })
  if (!response.ok) throw Error(await response.text())
  return response.json()
}

async function refresh() {
  const snapshot = $('#snapshot')
  clearTimeout(refreshTimer)
  try {
    const data = snapshot ? JSON.parse(snapshot.textContent) : await fetchHistory()
    if (!data.commits.length) throw Error('No commits to show.')
    $('.branch code').textContent = data.branch
    $('#progress').textContent = ''
    if (data.commits.at(-1).sha !== commits.at(-1)?.sha) {
      const initial = !commits.length
      const selected = initial ? location.hash.slice(1) : current().sha
      data.commits[0].subject = 'original prototype'
      decisions = data.decisions
      commits = data.commits.map(displayCommit)
      const keep = commits.findIndex(c => c.sha === selected)
      index = keep >= 0 ? keep : (initial ? 0 : commits.length - 1)
      if (initial) {
        lastEndpoint = index === 0 && commits.length > 1 ? 'before' : 'after'
        setHistory(params.has('history') || (index > 0 && index < commits.length - 1))
      }
      if (!fullHistory.checked) index = lastEndpoint === 'before' ? 0 : commits.length - 1
      if (initial || current().sha !== selected) {
        dock.hidden = false
        present()
      } else {
        updateDock()
        preload()
        if (panel === $('#commits')) renderList()
      }
    }
  } catch (error) {
    if (!commits.length) notice('Cannot read history. ' + error.message, refresh)
    else $('#progress').textContent = 'Refresh failed'
  }
  if (!snapshot) refreshTimer = setTimeout(refresh, 15_000)
}

function dispose(el) {
  if (!el) return
  // A failed navigation may leave an opaque browser error page in the iframe.
  el.contentDocument?.defaultView?.riverViewer?.dispose()
  el.remove()
}

function remember() {
  if (!scene()) return
  pose = scene().read()
  view = pose.view
  light = pose.light
}

// At most two scenes exist. The spare is either loading or paused on its first frame.
function discardSpare() {
  loading?.abort()
  loading = null
  dispose(spare)
  spare = null
}

function otherEndpoint() {
  if (fullHistory.checked || commits.length < 2) return
  return index === 0 ? commits.at(-1) : commits[0]
}

function preload() {
  const other = otherEndpoint()
  if (spare && spare.dataset.sha !== current().sha && spare.dataset.sha !== other?.sha) discardSpare()
  if (!other || other.unavailable || spare || navigator.connection?.saveData) return
  if (frame?.dataset.sha === current().sha) loadScene(other, mobile.matches)
}

function reveal(el, restore) {
  const win = el.contentWindow
  if (restore) win.riverViewer.resume(view, light, pose)
  if (frame !== el) {
    spare = null
    if (frame && frame.dataset.sha === otherEndpoint()?.sha) {
      frame.inert = true
      scene().pause()
      frame.style.visibility = 'hidden'
      spare = frame
    } else dispose(frame)
    frame = el
  }
  stage.style.background = ''
  el.inert = false
  el.style.visibility = 'visible'
  // Pre-gesture scenes use a single pointer handler directly on the canvas.
  $('#gestures').hidden = Boolean(win.document.querySelector('canvas').onpointerdown)
  notice()
  wake()
  if (!panel) win.focus()
  // Let the selected scene paint first. Never preload the whole timeline.
  if (!spare) requestAnimationFrame(preload)
}

// Yield between expensive build stages. Use the parent's frame clock because
// browsers may throttle animation callbacks in an invisible iframe.
const pointers = new Set()
let quietAt = 0
function prepareMobile(el, signal) {
  quietAt = performance.now() + 250
  el.waitForQuiet = async () => {
    while (!signal.aborted && el.dataset.sha !== current().sha) {
      await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)))
      if (!pointers.size && performance.now() >= quietAt) return
    }
  }
  signal.addEventListener('abort', () => { delete el.waitForQuiet }, { once: true })
}

function loadScene(commit, background = false) {
  const params = new URLSearchParams({ view, light, camera: 'evening', hud: 'off' })
  const initialPose = pose
  if (pose) params.set('pose', JSON.stringify(pose))
  const url = commit.asset ? './scenes/' + commit.asset + '/' : './scene/' + commit.sha
  const el = spare = document.createElement('iframe')
  el.dataset.sha = commit.sha
  el.title = 'Live 3D scene'
  el.inert = true
  el.style.visibility = 'hidden'
  loading = new AbortController()
  const { signal } = loading
  if (background) prepareMobile(el, signal)
  let observer
  const failed = reason => {
    if (signal.aborted) return
    discardSpare()
    // Speculative failures must not interrupt the scene the reader is using.
    if (commit.sha === current().sha) notice(reason, present)
  }
  const timeout = setTimeout(() => failed('The live scene timed out.'), 45_000)
  signal.addEventListener('abort', () => {
    clearTimeout(timeout)
    observer?.disconnect()
    el.onload = null
  }, { once: true })
  el.onload = () => {
    const win = el.contentWindow
    const doc = el.contentDocument
    const status = doc?.getElementById('status')
    if (!status) return failed('This commit could not be built. Try another or retry.')
    const ready = () => {
      if (signal.aborted) return
      if (!win.riverViewer) return failed('Camera controls unavailable for this commit.')
      loading.abort()
      loading = null
      doc.getElementById('hud').style.display = 'none'
      connect(win)
      doc.querySelector('canvas').addEventListener('webglcontextlost', () => {
        if (el === spare) discardSpare()
      })
      if (commit.sha !== current().sha) win.riverViewer.pause()
      else {
        // The reader can move or change lighting while a preload is in flight.
        if (frame && !frame.inert) remember()
        const changed = initialPose !== pose || params.get('view') !== view || params.get('light') !== light
        reveal(el, changed)
      }
    }
    observer = new MutationObserver(() => {
      if (/could not|error/i.test(status.textContent)) failed(status.textContent)
    })
    observer.observe(status, { childList: true, subtree: true })
    if (status.hidden) ready()
    else if (/could not|error/i.test(status.textContent)) failed(status.textContent)
    // Some revisions start their animation loop just after dispatching river-ready.
    else win.addEventListener('river-ready', () => queueMicrotask(ready), { once: true, signal })
  }
  el.src = url + '?' + params
  stage.append(el)
}

function present() {
  clearTimeout(launchTimer)
  if (frame && !frame.inert) {
    remember()
    // An early tap may beat preparation. Keep panning the visible endpoint
    // until the replacement has drawn, then transfer the latest pose.
    if (!mobile.matches || fullHistory.checked || frame.dataset.sha !== otherEndpoint()?.sha) {
      frame.inert = true
      frame.blur()
    }
  }
  history.replaceState(null, '', '#' + current().sha)
  wake()
  updateDock()
  notice()
  // Reuse the report's small still while the first endpoint builds.
  if (!frame) {
    const version = index === 0 ? 'before' : index === commits.length - 1 ? 'matched' : null
    stage.style.background = version && !current().unavailable
      ? `center / cover url("./report/frames/mobile-${version}-river-${light}.webp")`
      : ''
  }
  if (current().unavailable) {
    discardSpare()
    dispose(frame)
    frame = null
    notice('Unable to render this commit. Choose another revision.')
    return
  }
  // A quick reversal can return to the still-visible scene while the other loads.
  if (frame?.dataset.sha === current().sha) {
    if (fullHistory.checked || (mobile.matches && loading && !spare.waitForQuiet)) discardSpare()
    return reveal(frame, true)
  }
  if (spare?.dataset.sha === current().sha && !loading) return reveal(spare, true)
  loadingTimer = setTimeout(() => notice('Loading live scene…'), 180)
  if (spare?.dataset.sha === current().sha) return
  discardSpare()
  // Debounce rapid history stepping only. Comparison switches never wait on a timer.
  if (frame && fullHistory.checked) launchTimer = setTimeout(() => loadScene(current()), 90)
  else loadScene(current())
}

function select(i, keepList = false) {
  if (i < 0 || i >= commits.length) return
  if (!keepList) closePanel()
  if (i === index) return
  index = i
  present()
}

function changeCamera(nextView, nextLight) {
  closePanel()
  if (nextView) view = nextView
  if (nextLight) light = nextLight
  if (frame && !frame.inert) {
    if (nextView) scene().select(views.indexOf(view))
    if (nextLight) scene().lighting(light === 'night')
    remember()
    updateDock()
    frame.contentWindow.focus()
  } else {
    if (nextView) pose = null
    present()
  }
}

function keyboard(event) {
  if (event.altKey || event.metaKey || event.ctrlKey || !commits.length) return
  const key = event.key.toLowerCase()
  wake()
  if (panel && key === 'escape') {
    closePanel()
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }
  // Historical scenes bind these keys themselves. Keep them from
  // resetting the camera or showing their sample navigation.
  if (event.currentTarget !== window && (key === 'escape' || key === 'm' || key === 'h')) {
    event.stopImmediatePropagation()
    return
  }
  if (panel === $('#commits') && event.target === query) {
    const rows = $$('.entry')
    const active = list.querySelector('.active')
    if (key === 'enter') {
      event.preventDefault()
      const row = active ?? rows[0]
      if (row) {
        row.querySelector('.pick').click()
        closePanel()
      }
    }
    else if (key === 'arrowdown' || key === 'arrowup') {
      event.preventDefault()
      const i = active ? rows.indexOf(active) : -1
      active?.classList.remove('active')
      const row = rows[i + (key === 'arrowdown' ? 1 : -1)] ?? rows[key === 'arrowdown' ? 0 : rows.length - 1]
      row?.classList.add('active')
      row?.scrollIntoView({ block: 'nearest' })
    }
    return
  }
  const actions = {
    arrowleft: () => select(fullHistory.checked ? index - 1 : 0),
    arrowright: () => select(fullHistory.checked ? index + 1 : commits.length - 1),
    home: () => select(0), end: () => select(commits.length - 1),
    c: () => showPanel($('#commits')), v: () => showPanel($('#camera')),
    n: () => changeCamera(null, light === 'night' ? 'afternoon' : 'night'),
    '1': () => changeCamera('close'), '2': () => changeCamera('river'), '3': () => changeCamera('underneath'),
  }
  if (!Object.hasOwn(actions, key)) return
  event.preventDefault()
  event.stopImmediatePropagation()
  if (!event.repeat || key.startsWith('arrow')) actions[key]()
}

function connect(win) {
  win.addEventListener('keydown', keyboard, true)
  if (win !== window && mobile.matches) {
    const settle = () => { quietAt = performance.now() + 180 }
    const release = event => { pointers.delete(event.pointerId); settle() }
    win.addEventListener('pointerdown', event => pointers.add(event.pointerId), true)
    win.addEventListener('pointerup', release, true)
    win.addEventListener('pointercancel', release, true)
    win.addEventListener('wheel', settle, { passive: true })
    win.addEventListener('blur', () => pointers.clear())
  }
  win.addEventListener('pointermove', wake, { passive: true })
  win.addEventListener('pointerdown', event => {
    if (win === window && dock.contains(event.target)) return
    closePanel()
  }, true)
}

connect(window)
dock.onpointerenter = event => { if (event.pointerType === 'mouse') hover = true }
dock.onpointerleave = () => { hover = false; wake() }
dock.onfocusin = wake
fullHistory.onchange = () => {
  closePanel()
  setHistory(fullHistory.checked)
}
$('#before').onclick = () => select(0)
$('#after').onclick = () => select(commits.length - 1)
$('#chooser').onclick = () => showPanel($('#commits'))
$('#settings').onclick = () => showPanel($('#camera'))
query.oninput = renderList
for (const button of $$('.close')) button.onclick = closePanel
for (const button of $$('[data-view]')) button.onclick = () => changeCamera(button.dataset.view)
for (const button of $$('[data-light]')) button.onclick = () => changeCamera(null, button.dataset.light)
$('#first').onclick = () => select(0)
$('#last').onclick = () => select(commits.length - 1)
$('#prev').onclick = () => select(index - 1)
$('#next').onclick = () => select(index + 1)
refresh()
