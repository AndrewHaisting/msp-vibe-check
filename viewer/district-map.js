export function districtMap(readout, snapshot, write, selected) {
  const { sites, tiles, eye, memory, capacity, deferred, limits, draws, shadows, distant } = snapshot
  const map = document.createElement('canvas')
  const width = map.width = 600, height = map.height = 340
  map.style.cssText = 'position:static;width:100%;height:auto;pointer-events:none;margin-top:12px;border-radius:8px'
  map.setAttribute('role', 'img')
  map.setAttribute('aria-label', 'Tile grid with the eye in white and the selected tile in yellow')
  const ctx = map.getContext('2d')
  ctx.fillStyle = '#0a1924'
  ctx.fillRect(0, 0, width, height)
  const focus = tiles.find(tile => tile.key === selected)
  const side = tiles.length ? tiles[0].clip[2] - tiles[0].clip[0] : 128
  const [x, z, u, v] = focus?.clip ?? [eye[0], eye[2], eye[0], eye[2]]
  const dx = (x + u) / 2 - eye[0], dz = (z + v) / 2 - eye[2]
  const scale = Math.min(width / (Math.abs(dx) + side * 3), height / (Math.abs(dz) + side * 3), height / 9 / side)
  const left = width / 2 - dx * scale / 2, top = height / 2 - dz * scale / 2
  ctx.translate(left, top)
  for (const tile of tiles) {
    const [x, z, u, v] = tile.clip
    const a = (x - eye[0]) * scale, b = (z - eye[2]) * scale
    const w = (u - x) * scale, h = (v - z) * scale
    ctx.lineWidth = 1.5
    ctx.strokeStyle = tile.mounted ? '#65d2af' : tile.admitted ? '#ecad61' : '#455869'
    ctx.fillStyle = 'rgba(73,204,168,' + Math.min(.85, Math.sqrt(tile.triangles / 250000)) + ')'
    ctx.fillRect(a + 2, b + 2, w - 4, h - 4)
    ctx.strokeRect(a + 2, b + 2, w - 4, h - 4)
    if (tile !== focus) continue
    ctx.strokeStyle = '#ffe279'
    ctx.lineWidth = 4
    ctx.strokeRect(a + 2, b + 2, w - 4, h - 4)
  }
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#0a1924'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, 7, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.fill()
  readout.append(map)
  const mb = bytes => (bytes / 1048576).toFixed(1)
  const number = n => n.toLocaleString('en-US')
  write('small', side + ' m tiles · −Z up · white eye · green mounted · amber loading')
  if (focus) {
    write('p', 'Tile ' + focus.key + ' · ' + focus.layers.join(', '))
    write('small', focus.enabled + ' enabled draws · ' + number(focus.triangles) + ' triangles')
    write('small', mb(focus.memory) + ' MiB base · ' + number(focus.shadows) + ' shadow triangles')
  }
  write('p', mb(memory) + ' / ' + mb(capacity) + ' MiB in pool · ' + (deferred ?? 0) + ' deferred')
  write('small', (draws ?? 0) + ' / ' + limits.draws + ' reserved draws · ' + (distant?.draws ?? 0) + ' distant')
  write('small', number(shadows ?? 0) + ' / ' + number(limits.shadows) + ' shadow triangles')
  for (const site of sites.filter(site => site.admitted).sort((a, b) => b.triangles - a.triangles))
    write('small', site.id + ' · ' + site.pages + ' pages · ' + mb(site.meshBytes) + ' MiB · ' + number(site.triangles) + ' enabled triangles')
}
