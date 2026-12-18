// This fragment runs inside the historical scene's start() before its first draw.
{
  // The scene has its own framing shortcut and HUD. Keep both from
  // switching the viewer back to the original camera.
  window.addEventListener('keydown', event => {
    if (event.key === ' ' && !event.altKey && !event.metaKey && !event.ctrlKey) event.preventDefault()
    if (event.key.toLowerCase() === 'f') event.stopImmediatePropagation()
  }, true)
  hud.hidden = true
  controls({ canvas, camera, aim, keys })
  // Every scene starts at the river. The pinned source keeps its cameras in
  // a list, and this is the river's slot.
  select(1)
  lighting(new URLSearchParams(location.search).get('light') === 'night')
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
      light: night ? 'night' : 'afternoon',
      position: camera.position.toArray(), rotation: camera.rotation.toArray(),
      fov: camera.fov,
      yaw: aim.yaw,
      pitch: aim.pitch,
      zoom: aim.zoom,
    }),
    lighting,
  }
}
