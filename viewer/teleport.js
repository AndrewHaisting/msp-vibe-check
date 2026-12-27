export function teleport({ canvas, camera, aim, places, release, close }) {
  const menu = document.querySelector('#places')

  function visit({ position, view }) {
    release()
    aim.cancel()
    camera.position.copy(position)
    camera.userData.chart = null
    Object.assign(aim, { home: true, zoom: 1 })
    aim.reframe(view())
    close()
  }

  for (const place of places) {
    const item = document.createElement('button')
    item.textContent = place.name
    item.onclick = () => visit(place)
    menu.append(item)
  }
  addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || canvas.hasAttribute('aria-busy')) return
    if (e.key === 'Home') visit(places[0])
  })
}
