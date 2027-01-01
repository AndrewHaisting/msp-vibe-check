import { Vector3 } from 'three'

const ink = '#163241'
const teal = '#006d68'
const east = '#964323'

function coordinates({ latitude, longitude }) {
  return Math.abs(latitude).toFixed(5) + '°' + (latitude < 0 ? 'S' : 'N') + '  ' +
    Math.abs(longitude).toFixed(5) + '°' + (longitude < 0 ? 'W' : 'E')
}

export function survey(canvas, places, origin) {
  const ctx = canvas.getContext('2d')
  const zero = new Vector3()
  const used = []
  function fits(x, y, width, height) {
    if (x < 0 || x + width > innerWidth || y < 0 || y + height > innerHeight) return false
    if (used.some(r => x < r.right && x + width > r.left && y < r.bottom && y + height > r.top)) return false
    used.push({ left: x - 5, right: x + width + 5, top: y - 5, bottom: y + height + 5 })
    return true
  }
  function resize() {
    canvas.width = innerWidth * devicePixelRatio
    canvas.height = innerHeight * devicePixelRatio
    canvas.style.width = innerWidth + 'px'
    canvas.style.height = innerHeight + 'px'
    ctx.scale(devicePixelRatio, devicePixelRatio)
    ctx.textBaseline = 'middle'
  }
  resize()
  window.addEventListener('resize', resize)

  function line(a, b, color, width = 1.5) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }

  function label(at, title, color, detail, side = 1) {
    if (at.x < 0 || at.x > innerWidth || at.y < 0 || at.y > innerHeight) return
    ctx.font = '600 13px system-ui'
    const width = Math.max(ctx.measureText(title).width, detail ? 178 : 0) + 20
    const height = detail ? 46 : 26
    const gap = color === teal ? 34 : 14
    const candidates = [gap, -width - gap].map(dx => at.x + dx)
    if (side < 0) candidates.reverse()
    let x = candidates.find(x => fits(x, at.y - height / 2, width, height))
    if (x === undefined) {
      x = Math.max(6, Math.min(innerWidth - width - 6, at.x - width / 2))
      const y = [-1, 1, -2, 2].map(row => at.y + row * (height + 14))
        .find(mid => fits(x, mid - height / 2, width, height))
      if (y === undefined) return
      line(at, { x: at.x, y }, color)
      at = { x: at.x, y }
    }
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, at.y - height / 2, width, height, 6)
    ctx.fill()
    ctx.fillStyle = 'white'
    ctx.fillText(title, x + 10, at.y - (detail ? 9 : 0))
    if (detail) {
      ctx.font = '12px monospace'
      ctx.fillText(detail, x + 10, at.y + 10)
    }
  }

  return (camera, visible) => {
    visible = visible && Math.abs(camera.position.y) >= 250
    canvas.hidden = !visible
    if (!visible) return
    used.length = 0
    used.push(document.querySelector('aside').getBoundingClientRect())
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    function project(point) {
      const v = point.clone().project(camera)
      if (v.z < -1 || v.z > 1) return null
      return { x: (1 + v.x) * innerWidth / 2, y: (1 - v.y) * innerHeight / 2 }
    }

    const center = project(zero)
    const ticks = []
    if (center) {
      for (const [dx, dz, name, color] of [[0,-1,'N',teal], [0,1,'S',teal], [1,0,'E',east], [-1,0,'W',east]]) {
        for (let meters = 500; meters <= 2500; meters += 500) {
          const tick = project(new Vector3(dx * meters, 0, dz * meters))
          if (!tick) break
          line(center, tick, color, 1)
          ctx.fillStyle = color
          ctx.fillRect(tick.x - 3, tick.y - 3, 6, 6)
          ticks.push({ tick, color, text: name + ' ' + meters + ' m' })
        }
      }
    }
    const pins = places.map(place => project(place.point))
    if (places.length === 2 && pins.every(Boolean)) {
      const [a, b] = pins
      ctx.setLineDash([5, 5])
      line(a, b, ink)
      ctx.setLineDash([])
      const distance = places[0].point.distanceTo(places[1].point)
      label({ x: a.x * .35 + b.x * .65, y: a.y * .35 + b.y * .65 }, (distance / 1000).toFixed(3) + ' km', ink)
    }
    function mark(point, title, detail, color, side) {
      if (!point) return
      ctx.beginPath()
      ctx.arc(point.x, point.y, 5, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
      ctx.strokeStyle = 'white'
      ctx.lineWidth = 2
      ctx.stroke()
      label(point, title, color, detail, side)
    }
    places.forEach((place, i) => {
      if (!pins[i]) return
      const angle = place.heading * Math.PI / 180
      const end = project(place.point.clone().add(new Vector3(Math.sin(angle), 0, -Math.cos(angle))))
      if (end) {
        const a = Math.atan2(end.y - pins[i].y, end.x - pins[i].x)
        const point = (length, turn = 0) => ({ x: pins[i].x + length * Math.cos(a + turn), y: pins[i].y + length * Math.sin(a + turn) })
        line(pins[i], point(32), teal, 3)
        for (const turn of [-.2, .2]) line(point(32), point(23, turn), teal, 3)
      }
      mark(pins[i], place.label + ' · ' + place.heading + '°', coordinates(place), teal, 1)
    })
    if (origin) mark(center, 'Origin · 0 m east / 0 m north', coordinates(origin), ink, -1)
    ctx.font = 'bold 12px system-ui'
    for (const { tick, color, text } of ticks) {
      if (!fits(tick.x + 7, tick.y - 19, ctx.measureText(text).width, 14)) continue
      ctx.fillStyle = color
      ctx.fillText(text, tick.x + 7, tick.y - 12)
    }
  }
}
