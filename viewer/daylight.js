import { dates, minneapolisTime } from '../scene/environment/calendar.js'

export function daylight(camera, aim) {
  const url = new URL(location.href)
  const menu = document.querySelector('#daylight')
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  })
  for (const [key, date] of Object.entries(dates))
    menu.add(new Option(format.format(new Date(date)), key))
  const key = url.searchParams.get('sun')
  if (Object.hasOwn(dates, key)) menu.value = key
  const view = url.searchParams.get('view')?.split(',').map(Number)
  if (view?.length === 6 && view.every(n => Number.isFinite(n) && Math.abs(n) < 30000000)) {
    camera.position.fromArray(view)
    aim.zoom = view[5] / camera.fov
    aim.look(view[3], view[4])
  }
  menu.onkeydown = event => event.stopPropagation()
  const clock = document.querySelector('#clock')
  const input = document.querySelector('#when')
  const local = url.searchParams.get('when')
  if (minneapolisTime(local)) {
    menu.add(new Option('Custom time', 'custom'))
    menu.value = 'custom'
    input.value = local
  } else input.value = dates[menu.value]?.slice(0, 16) ?? '2026-07-15T17:00'
  clock.onkeydown = event => {
    if (event.key !== 'Escape') event.stopPropagation()
  }
  input.oninput = () => input.setCustomValidity('')
  clock.onsubmit = event => {
    event.preventDefault()
    if (!minneapolisTime(input.value)) {
      input.setCustomValidity('Choose a time outside the spring clock change.')
      input.reportValidity()
      return
    }
    url.searchParams.delete('sun')
    url.searchParams.set('when', input.value)
    reload()
  }
  menu.onchange = () => {
    if (menu.value === 'custom') return
    url.searchParams.delete('when')
    if (menu.value) url.searchParams.set('sun', menu.value)
    else url.searchParams.delete('sun')
    reload()
  }
  function reload() {
    url.searchParams.set('view', [...camera.position, aim.yaw, aim.pitch, camera.fov].map(n => n.toFixed(6)).join(','))
    location.assign(url)
  }
}
