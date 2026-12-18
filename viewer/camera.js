// This fragment runs inside the scene's start() before its first draw.
{
  window.addEventListener('keydown', event => {
    if (event.key === ' ' && !event.altKey && !event.metaKey && !event.ctrlKey) event.preventDefault()
  }, true)
  hud.hidden = true
  controls({ canvas, camera, aim, keys })
  // Start at the river. The pinned source keeps its cameras in a list.
  select(1)
  lighting(false)
  // Night turns on the lamps and swaps the sky, which builds shaders and
  // uploads textures on first use. Draw a night frame once now,
  // before the first visible frame, so switching later never stalls.
  {
    lighting(true)
    draw(performance.now())
    lighting(false)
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
