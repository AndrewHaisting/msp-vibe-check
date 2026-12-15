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
  // Touch-enabled revisions moved the three input offsets into gestures().
  const controls = typeof aim === 'undefined' ? null : aim
  function restore(view, light, saved) {
    const target = viewNames.indexOf(view)
    select(target < 0 ? 1 : target)
    lighting(light === 'night')
    if (!saved) return
    // Keep the original mouse deltas so the next drag or wheel event doesn't
    // jump, even when changing between revisions with different base cameras.
    if (controls) {
      controls.yaw = saved.yaw
      controls.pitch = saved.pitch
      controls.zoom = saved.zoom
    } else {
      yaw = saved.yaw
      pitch = saved.pitch
      zoom = saved.zoom
    }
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
  window.riverViewer = {
    read: () => ({
      view: viewNames[index], light: night ? 'night' : 'afternoon',
      framing: document.body.dataset.framing || 'evening',
      position: camera.position.toArray(), rotation: camera.rotation.toArray(),
      fov: camera.fov,
      yaw: controls?.yaw ?? yaw,
      pitch: controls?.pitch ?? pitch,
      zoom: controls?.zoom ?? zoom,
    }),
    select, lighting,
    pause() {
      keys.clear()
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
