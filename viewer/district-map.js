export function districtMap(readout, snapshot, write) {
  const { sites, eye, memory, capacity, deferred } = snapshot
  const map = document.createElement('canvas')
  map.width = 480
  map.height = 280
  map.style.cssText = 'position:static;width:100%;height:auto;pointer-events:none'
  const ctx = map.getContext('2d')
  ctx.fillStyle = '#10212b'
  ctx.fillRect(0, 0, 480, 280)
  ctx.translate(240, 140)
  const scale = .19
  for (const { min, max, mounted, admitted, triangles } of sites) {
    const x = (min[0] - eye[0]) * scale, z = (min[2] - eye[2]) * scale
    const w = (max[0] - min[0]) * scale, h = (max[2] - min[2]) * scale
    ctx.strokeStyle = mounted ? '#90f1c2' : admitted ? '#ffd997' : '#81919d'
    ctx.fillStyle = 'rgba(255,146,74,' + Math.min(.9, triangles / 500000) + ')'
    ctx.fillRect(x, z, w, h)
    ctx.strokeRect(x, z, w, h)
  }
  ctx.fillStyle = '#fff'
  ctx.fillRect(-4, -4, 8, 8)
  readout.append(map)
  write('small', 'Eye at center · −Z up · green mounted · amber loading · fill by triangles')
  const mb = bytes => (bytes / 1048576).toFixed(1)
  write('p', mb(memory) + ' / ' + mb(capacity) + ' MiB in pool · ' + (deferred ?? 0) + ' deferred')
  for (const site of sites.filter(site => site.admitted).sort((a, b) => b.triangles - a.triangles))
    write('small', site.id + ' · ' + site.pages + ' pages · ' + mb(site.meshBytes) + ' MiB · ' + site.triangles + ' enabled triangles')
}
