// All captions, links and entries work as plain HTML on disk.
const dialog = document.getElementById('viewer')
const photo = dialog.querySelector('img')
const count = document.getElementById('count')
const caption = document.getElementById('caption')
const frames = [...document.querySelectorAll('figure a')]
let index = 0

function view(i) {
  index = (i + frames.length) % frames.length
  const link = frames[index]
  const text = link.closest('figure').querySelector('figcaption').textContent.trim()
  const title = link.closest('article').querySelector('h3').textContent
  photo.src = link.href
  photo.alt = link.querySelector('img').alt
  caption.textContent = title + ' · ' + text
  count.textContent = index + 1 + ' / ' + frames.length
}

if (dialog.showModal) {
  frames.forEach((link, i) => {
    link.addEventListener('click', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      view(i)
      dialog.showModal()
    })
  })
  dialog.addEventListener('keydown', (e) => {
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

const links = [...document.querySelectorAll('.chapters a')]
function locate() {
  const here = links.findLast(
    (a) => document.getElementById(a.hash.slice(1)).getBoundingClientRect().top <= 90,
  )
  for (const link of links) {
    if (link === here) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
locate()
addEventListener('scroll', locate, { passive: true })
