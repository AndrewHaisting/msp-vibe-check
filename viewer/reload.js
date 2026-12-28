function yieldToInput(resume) {
  setTimeout(resume, 0)
}

export function districtReload(districts, camera, canvas, redraw) {
  const notice = document.querySelector('#notice')
  let pending
  async function refresh() {
    notice.textContent = 'Rebuilding tiles…'
    notice.hidden = false
    try {
      const response = await fetch('/districts.json')
      if (!response.ok) throw Error(await response.text())
      const { sites, tiles, compiled, distant } = await response.json()
      if (!districts.replace(sites, tiles, distant)) {
        location.reload()
        return
      }
      await districts.prepare(camera.position, canvas.height * camera.projectionMatrix.elements[5] / 2, yieldToInput, camera)
      notice.hidden = true
      redraw()
      return compiled
    } catch (error) {
      notice.textContent = error.message + ' · Press R to retry'
      throw error
    }
  }
  window.riverReload = () => pending ??= refresh().finally(() => { pending = null })
  addEventListener('keydown', event => {
    if (event.key.toLowerCase() !== 'r' || event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.matches('input, select, textarea') || canvas.hasAttribute('aria-busy')) return
    window.riverReload().catch(error => console.error(error))
  })
}
