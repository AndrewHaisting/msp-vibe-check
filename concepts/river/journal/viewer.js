// All captions, links and entries work as plain HTML on disk.
const dialog = document.getElementById('viewer')
const photo = dialog.querySelector('img')
const count = document.getElementById('count')
const caption = document.getElementById('caption')
const frames = [...document.querySelectorAll('figure a')]
const detail = document.getElementById('detail')
const sheet = document.getElementById('sheet')
let index = 0

function zoom(actual, x = 0.5, y = 0.5) {
  sheet.classList.toggle('native', actual)
  sheet.tabIndex = actual ? 0 : -1
  detail.textContent = actual ? 'Fit' : '1:1'
  detail.setAttribute('aria-label', actual ? 'Fit entire screenshot' : 'Inspect at full resolution')
  if (actual) {
    sheet.scrollLeft = x * sheet.scrollWidth - sheet.clientWidth / 2
    sheet.scrollTop = y * sheet.scrollHeight - sheet.clientHeight / 2
  }
}
function checkSize() {
  if (!dialog.open) return
  detail.disabled =
    !sheet.classList.contains('native') &&
    photo.naturalWidth <= sheet.clientWidth &&
    photo.naturalHeight <= sheet.clientHeight
}

function view(i) {
  index = (i + frames.length) % frames.length
  const link = frames[index]
  const text = link.closest('figure').querySelector('figcaption').textContent.trim()
  const title = link.closest('article').querySelector('h3').textContent
  const thumb = link.querySelector('img')
  const width = thumb.getAttribute('width')
  const height = thumb.getAttribute('height')
  // A matched pair can share the same inspection point.
  if (width !== photo.getAttribute('width') || height !== photo.getAttribute('height')) zoom(false)
  dialog.style.setProperty('--source-width', width + 'px')
  photo.width = Number(width)
  photo.height = Number(height)
  photo.src = link.href
  photo.alt = thumb.alt
  caption.textContent = title + ' · ' + text
  count.textContent = index + 1 + ' / ' + frames.length
}

if (dialog.showModal) {
  detail.addEventListener('click', () => zoom(!sheet.classList.contains('native')))
  photo.addEventListener('click', (event) => {
    if (detail.disabled) return
    const box = photo.getBoundingClientRect()
    zoom(
      !sheet.classList.contains('native'),
      (event.clientX - box.left) / box.width,
      (event.clientY - box.top) / box.height,
    )
  })
  new ResizeObserver(checkSize).observe(sheet)
  photo.addEventListener('load', checkSize)
  dialog.addEventListener('close', () => zoom(false))
  frames.forEach((link, i) => {
    link.addEventListener('click', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      view(i)
      dialog.showModal()
    })
  })
  dialog.addEventListener('keydown', (e) => {
    if (e.target === sheet && sheet.classList.contains('native')) return
    if (e.key === 'ArrowLeft') view(index - 1)
    if (e.key === 'ArrowRight') view(index + 1)
  })
  dialog.querySelectorAll('[data-step]').forEach((button) => {
    button.addEventListener('click', () => view(index + Number(button.dataset.step)))
  })
  document.getElementById('close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (e.clientX < box.left || e.clientY < box.top || e.clientX > box.right || e.clientY > box.bottom)
      dialog.close()
  })
}

// Page through whole chapter names on phones. Keep native fragment links
// and horizontal scrolling usable with or without the controls.
const strip = document.querySelector('.chapters')
const links = [...strip.querySelectorAll('a')]
const anchors = links.map((link) => document.getElementById(link.hash.slice(1)))
const prev = document.getElementById('previous-chapters')
const next = document.getElementById('next-chapters')
let current

function edges() {
  prev.disabled = strip.scrollLeft < 1
  next.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 1
}
function reveal(link) {
  if (!link || prev.hidden) return
  const start = link.offsetLeft - strip.scrollLeft
  if (start < -1 || start + link.offsetWidth > strip.clientWidth + 1)
    strip.scrollLeft = link.offsetLeft - (strip.clientWidth - link.offsetWidth) / 2
}
function locate() {
  const threshold = strip.offsetHeight + 32
  const i = anchors.findLastIndex((section) => section.getBoundingClientRect().top <= threshold)
  const here = links[Math.max(0, i)]
  if (current === here) return
  current?.removeAttribute('aria-current')
  current = here
  current.setAttribute('aria-current', 'location')
  reveal(current)
}
function fit() {
  // Measure the text in the user's font before deciding if it fits in one row.
  prev.hidden = next.hidden = true
  strip.classList.remove('paged')
  if (strip.scrollWidth > strip.clientWidth) {
    const widest = Math.max(...links.map((link) => link.offsetWidth))
    prev.hidden = next.hidden = false
    const slots = Math.max(1, Math.floor(strip.clientWidth / (widest + 12)))
    strip.style.setProperty('--slot', 100 / slots + '%')
    strip.classList.add('paged')
    reveal(strip.contains(document.activeElement) ? document.activeElement : current)
    edges()
  }
}
prev.onclick = () => {
  strip.scrollLeft -= strip.clientWidth
}
next.onclick = () => {
  strip.scrollLeft += strip.clientWidth
}
strip.addEventListener('scroll', edges, { passive: true })
strip.addEventListener('focusin', (e) => reveal(e.target))
locate()
new ResizeObserver(fit).observe(strip.parentElement)
addEventListener('scroll', locate, { passive: true })
