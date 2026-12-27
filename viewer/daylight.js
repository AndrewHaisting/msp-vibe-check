import { atLocalTime, localTime, solar, sunCrossings } from '../scene/engine/sun.js'

const winds = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest']
const spoken = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })

export function describeSun({ azimuth, elevation }) {
  const side = winds[Math.round(azimuth / 45) % 8]
  if (elevation < -.27) return 'Sun below the horizon'
  return `Sun ${Math.max(0, Math.round(elevation))}° up in the ${side}`
}

export function daylight({ setTime }) {
  const query = selector => document.querySelector(selector)
  const day = query('#day-of-year'), minute = query('#time-of-day'), when = query('#when'), where = query('#where-sun')
  let year

  function show(date) {
    const local = localTime(date)
    year = local.year
    day.value = local.day
    minute.value = local.minute
    when.textContent = spoken.format(date)
    where.textContent = describeSun(solar(date))
    day.setAttribute('aria-valuetext', when.textContent)
    minute.setAttribute('aria-valuetext', when.textContent)
  }
  const chosen = () => ({ year, day: Number(day.value), minute: Number(minute.value) })
  for (const slider of [day, minute]) slider.oninput = () => setTime(atLocalTime(chosen()))
  for (const button of document.querySelectorAll('[data-sun]')) button.onclick = () => {
    const { sun } = button.dataset
    setTime(sun === 'now' ? new Date() : atLocalTime({ ...chosen(), minute: sunCrossings(chosen())[sun] + (sun === 'sunrise' ? 25 : -25) }))
  }
  return show
}
