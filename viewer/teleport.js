import { stops } from './places.js'

export function teleport({ canvas, camera, aim, home, framePlace, release, close }) {
  const menu = document.querySelector('#places')
  const choices = []
  let index = 0

  function visit(next) {
    const { position, angles } = choices[next]
    release()
    aim.cancel()
    camera.position.copy(position)
    camera.userData.chart = null
    Object.assign(aim, { home: true, zoom: 1 })
    aim.reframe(framePlace(angles))
    choices[index].item.removeAttribute('aria-current')
    index = next
    choices[index].item.setAttribute('aria-current', 'location')
    close()
  }

  function add(name, position, angles) {
    const i = choices.length
    const item = document.createElement('button')
    item.textContent = name
    item.onclick = () => visit(i)
    menu.append(item)
    choices.push({ item, position, angles })
  }

  add('Grain Belt sign', home)
  for (const [region, places] of stops) {
    const heading = document.createElement('h3')
    heading.textContent = region
    menu.append(heading)
    for (const [name, x, y, z, yaw, pitch] of places) add(name, { x, y, z }, { yaw, pitch })
  }
  addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || canvas.hasAttribute('aria-busy')) return
    if (e.key === 'Home') visit(0)
    else if (e.key === ']' || e.key === '[') {
      visit((index + (e.key === ']' ? 1 : -1) + choices.length) % choices.length)
    } else return
    e.preventDefault()
  })
}
