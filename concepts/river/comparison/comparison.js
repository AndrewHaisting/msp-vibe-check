const el = (s) => document.querySelector(s)
const clone = (s) => el(s).content.firstElementChild.cloneNode(true)
const newSet = new URLSearchParams(location.search).get('set') === 'reframed'
const views = [
  [
    'River',
    'Moving closer to the bridge separates the sign from the high-rise. The wider lens includes more of the reflection.',
  ],
  ['Close', 'Raising the eye above the handrail restores the top edge of the sign.'],
  ['Underneath', 'Moving toward the upstream edge opens a gap between the sign and the first girder.'],
]
const lights = ['Afternoon', 'Night']
const names = newSet ? lights : ['Before', 'Updated']
const groups = []
const dialog = el('dialog')
const picture = el('#picture')
const range = el('input')
const choices = [el('#a'), el('#split'), el('#b')]
let current = 0

function reveal(amount) {
  range.value = amount
  picture.style.setProperty('--cut', amount + '%')
  const selected = amount === 100 ? 0 : amount === 0 ? 2 : 1
  choices.forEach((button, i) => button.setAttribute('aria-pressed', selected === i))
  range.setAttribute(
    'aria-valuetext',
    amount + '% ' + names[0] + ', ' + (100 - amount) + '% ' + names[1],
  )
  picture.classList.toggle('single', selected !== 1)
  el('#jump').href = groups[current].frames[newSet && amount >= 50 ? 0 : 1].url
}

function show(index, amount) {
  current = (index + groups.length) % groups.length
  const { title, frames } = groups[current]
  el('#label').textContent = title
  for (const [i, s] of ['#left', '#right'].entries()) {
    const image = el(s)
    image.src = frames[i].src
    image.alt = frames[i].caption
  }
  reveal(amount)
  if (!dialog.open) dialog.showModal()
  if (actual) centerSign()
}

function pair(view, light, description) {
  const index = groups.length
  const place = view.toLowerCase()
  const title = newSet ? view : view + ' · ' + light
  const frames = []
  const article = clone('#pair')
  article.id = newSet ? place : place + '-' + light.toLowerCase()
  article.querySelector('h2').textContent = title
  article.querySelector('.slide').onclick = () => show(index, 50)
  article.querySelector('.slide').setAttribute('aria-label', 'Compare ' + title)
  const note = article.querySelector('.note')
  if (description) {
    note.textContent = description
    if (!newSet) {
      const alternate = document.createElement('a')
      alternate.textContent = 'See the new framing ↗'
      alternate.href = 'index.html?set=reframed#' + place
      note.append(' ', alternate)
    }
  } else note.remove()
  for (const [i, label] of names.entries()) {
    const when = (newSet ? label : light).toLowerCase()
    const set = newSet ? 'reframed' : i === 0 ? 'before' : 'matched'
    const src = 'frames/' + set + '-' + place + '-' + when + '.webp'
    const url = '../index.html?view=' + place + '&light=' + when + (newSet ? '' : '&camera=original')
    const caption = title + ' · ' + label
    frames.push({ src, url, caption })
    const figure = clone('#frame')
    const launch = figure.querySelector('.image')
    launch.href = src
    launch.setAttribute('aria-label', 'Enlarge ' + caption)
    launch.onclick = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      show(index, i === 0 ? 100 : 0)
    }
    const img = figure.querySelector('img')
    img.alt = caption
    if (index > 0) img.loading = 'lazy'
    img.src = src
    figure.querySelector('figcaption span').textContent = label
    const link = figure.querySelector('figcaption a')
    if (newSet || i === 1) {
      link.textContent = 'Explore ↗'
      link.href = url
      link.setAttribute('aria-label', 'Explore ' + caption + ' in 3D')
    } else {
      link.href = src
      link.textContent = 'd215a50 ↗'
      link.setAttribute('aria-label', 'Open full-resolution baseline for ' + title)
    }
    article.querySelector('.pair').append(figure)
  }
  const focus = {
    River: newSet ? [565, 282] : [492, 248],
    Close: newSet ? [1340, 350] : [1410, 206],
    Underneath: [305, 222],
  }[view]
  groups.push({ title, frames, focus })
  el('main').append(article)
  return article.id
}

const active = el(newSet ? '#reframed' : '#matched')
active.setAttribute('aria-current', 'page')
document.title = 'Hennepin Avenue · ' + active.textContent
el('#intro').textContent = newSet
  ? 'Three new camera positions, each shown in afternoon light and at night.'
  : 'Identical camera positions, angles and lenses. Select Compare to slide between renders.'
for (const [name, description] of views) {
  const id = pair(
    name,
    'Afternoon',
    newSet
      ? description
      : name === 'Close'
        ? 'The taller rail obscures the treetops in the original view. The top of the sign falls outside the frame.'
        : '',
  )
  if (!newSet) pair(name, 'Night')
  const link = document.createElement('a')
  link.href = '#' + id
  link.textContent = name
  el('#places').append(link)
}

choices[0].textContent = names[0]
choices[2].textContent = names[1]
choices.forEach((btn, i) => (btn.onclick = () => reveal([100, 50, 0][i])))
el('#previous').onclick = () => show(current - 1, Number(range.value))
el('#next').onclick = () => show(current + 1, Number(range.value))
el('#exit').onclick = () => dialog.close()
range.oninput = () => reveal(Number(range.value))
dialog.onkeydown = (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.target === range) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    show(current + (e.key === 'ArrowRight' ? 1 : -1), Number(range.value))
  }
}
dialog.onclick = (e) => {
  if (e.target === dialog || e.target.classList.contains('stage')) dialog.close()
}

// Inspect the same source pixels in both images. Keep the divider fixed
// when panning. Start each crop on the sign, then allow the full frame.
const size = el('#size')
let actual = false
let drag
let offsetX = 0,
  offsetY = 0
// Preserve the inspected point when the screen rotates. Near an edge the
// larger viewport may clamp the crop, so keep the requested center separately.
let center
function position(x, y) {
  offsetX = Math.round(Math.max(0, Math.min(1920 - picture.clientWidth, x)))
  offsetY = Math.round(Math.max(0, Math.min(1080 - picture.clientHeight, y)))
  picture.style.setProperty('--position', -offsetX + 'px ' + -offsetY + 'px')
}
function pan(x, y) {
  position(x, y)
  center = [offsetX + picture.clientWidth / 2, offsetY + picture.clientHeight / 2]
}
function recenter() {
  position(center[0] - picture.clientWidth / 2, center[1] - picture.clientHeight / 2)
}
function centerSign() {
  center = groups[current].focus
  recenter()
}
function inspection(on) {
  actual = on
  drag = null
  picture.classList.toggle('actual', actual)
  picture.tabIndex = actual ? 0 : -1
  size.textContent = actual ? 'Fit' : '1:1'
  size.setAttribute('aria-label', actual ? 'Fit entire image' : 'Inspect at full resolution')
  el('.tip').textContent = actual
    ? 'Drag the image to pan or the line to compare'
    : 'Drag across the image to compare'
  if (actual) centerSign()
}
size.onclick = () => inspection(!actual)
dialog.addEventListener('close', () => inspection(false))
new ResizeObserver(() => {
  if (actual) recenter()
}).observe(picture)
picture.onpointerdown = (e) => {
  if (!actual || e.button !== 0 || !e.isPrimary) return
  const split = !!e.target.closest('.line')
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    offsetX,
    offsetY,
    split,
    start: Number(range.value),
  }
  picture.setPointerCapture(e.pointerId)
}
picture.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return
  const dx = e.clientX - drag.x
  if (drag.split)
    reveal(Math.max(0, Math.min(100, Math.round(drag.start + (100 * dx) / picture.clientWidth))))
  else pan(drag.offsetX - dx, drag.offsetY - (e.clientY - drag.y))
}
picture.onlostpointercapture = () => {
  drag = null
}
picture.onkeydown = (e) => {
  if (!actual || e.target !== picture || !e.key.startsWith('Arrow')) return
  e.stopPropagation()
  e.preventDefault()
  pan(
    offsetX + 80 * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')),
    offsetY + 80 * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp')),
  )
}

if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
