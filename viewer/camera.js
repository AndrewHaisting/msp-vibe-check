// This fragment runs inside the historical scene's start() before its first draw.
{
  // The scene has its own framing shortcut and HUD. Keep both from
  // switching the viewer back to the original camera.
  window.addEventListener('keydown', event => {
    if (event.key === ' ' && !event.altKey && !event.metaKey && !event.ctrlKey) event.preventDefault()
    if (event.key.toLowerCase() === 'f') event.stopImmediatePropagation()
  }, true)
  const params = new URLSearchParams(location.search)
  const viewNames = ['close', 'river', 'underneath']
  hud.hidden = true
  controls({ canvas, camera, aim, keys })
  function restore(view, light, saved) {
    const target = viewNames.indexOf(view)
    select(target < 0 ? 1 : target)
    lighting(light === 'night')
    if (!saved) return
    // Keep the original mouse deltas so the next drag or wheel event doesn't
    // jump, even when changing between revisions with different base cameras.
    aim.yaw = saved.yaw
    aim.pitch = saved.pitch
    aim.zoom = saved.zoom
    camera.position.fromArray(saved.position)
    frame()
    poseCorrection = {
      x: saved.rotation[0] - camera.rotation.x,
      y: saved.rotation[1] - camera.rotation.y,
      scale: saved.fov / camera.fov,
    }
    frame()
  }
  restore(params.get('view'), params.get('light'), JSON.parse(params.get('pose') || 'null'))
  // Night turns on the lamps and swaps the sky, which builds shaders and
  // uploads textures on first use. Draw the opposite lighting once now,
  // before the first visible frame, so switching later never stalls.
  {
    const current = night
    lighting(!current)
    draw(performance.now())
    lighting(current)
  }
  window.riverViewer = {
    read: () => ({
      view: viewNames[index], light: night ? 'night' : 'afternoon',
      framing: document.body.dataset.framing || 'evening',
      position: camera.position.toArray(), rotation: camera.rotation.toArray(),
      fov: camera.fov,
      yaw: aim.yaw,
      pitch: aim.pitch,
      zoom: aim.zoom,
    }),
    select, lighting,
    pause() {
      keys.clear()
      aim.cancel()
      renderer.setAnimationLoop(null)
    },
    resume(view, light, saved) {
      restore(view, light, saved)
      // Paint the current camera before revealing the canvas, even with reduced motion.
      last = performance.now()
      draw(last)
      renderer.setAnimationLoop(draw)
    },
    dispose() {
      renderer.setAnimationLoop(null)
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
