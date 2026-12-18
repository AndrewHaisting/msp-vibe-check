export function mobileProbe(canvas, camera) {
  const readyMs = Math.round(performance.now())
  const initial = camera.quaternion.clone()
  const phases = ['idle', 'slowPan', 'fastReversals', 'nightPan']
  const intervals = phases.map(() => [])
  let last, dragging = false, night = false, moved = false, done = false
  const pointer = (type, dx = 0) => canvas.dispatchEvent(new PointerEvent(type, {
    pointerId: 77, pointerType: 'touch', clientX: innerWidth * (0.5 + dx),
    clientY: innerHeight / 2, bubbles: true, buttons: type === 'pointerup' ? 0 : 1,
  }))

  function finish(error) {
    if (done) return
    done = true
    if (dragging) pointer('pointerup')
    const results = Object.fromEntries(phases.map((phase, i) => {
      const times = intervals[i].sort((a, b) => a - b)
      return [phase, {
        intervals: times.length,
        p99Ms: times[Math.ceil(times.length * 0.99) - 1],
        worstMs: times.at(-1),
        gapsOver25Ms: times.filter(t => t > 25).length,
      }]
    }))
    const report = error ? { error } : {
      readyMs, viewport: [innerWidth, innerHeight], render: [canvas.width, canvas.height],
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, results,
    }
    navigator.sendBeacon(location.pathname, JSON.stringify(report))
    location.replace('about:blank')
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finish('Page backgrounded')
  })
  canvas.addEventListener('webglcontextlost', () => finish('WebGL context lost'))
  function step(now) {
    if (done) return
    const seconds = (now - readyMs) / 1000
    if (document.hidden) return finish('Page backgrounded')
    if (seconds >= 12) return finish(moved && night && intervals.slice(1).every(group => group.length)
      ? null : 'Incomplete pan or lighting change')
    if (seconds >= 3) {
      if (!dragging) {
        pointer('pointerdown')
        dragging = true
      }
      if (seconds >= 9 && !night) {
        document.querySelector('[data-light="night"]').click()
        night = true
      }
      pointer('pointermove', 0.38 * Math.sin((seconds - 3) * Math.PI * (seconds < 6 ? 1 / 3 : 2)))
    }
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
  return now => {
    moved ||= initial.angleTo(camera.quaternion) > 0.01
    if (last !== undefined && !done) {
      const phase = Math.max(0, Math.min(3, Math.floor((last - readyMs) / 3000)))
      intervals[phase].push(Math.round((now - last) * 100) / 100)
    }
    last = now
  }
}
