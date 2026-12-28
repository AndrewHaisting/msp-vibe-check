export function imprintBook(materials) {
  const painted = new Set(), sheets = new Set()
  let revision = 0
  function job({ key, id }, stamps) {
    const index = id + ':' + key
    const rows = stamps.map(stamp => {
      const sheet = materials[stamp.surface]?.imprints
      if (!sheet) throw Error('Unknown imprint material ' + stamp.surface)
      sheets.add(sheet)
      return { stamp, sheet }
    })
    let needed = false, version = -1
    function select(pool, distance) {
      if (version !== revision) {
        version = revision
        needed = !painted.has(index)
      }
      if (!needed || distance > 144) {
        for (const row of rows) row.entry = null
        return
      }
      for (const row of rows) row.entry = pool.want(row.stamp.pattern, distance + 400)
    }
    function update(work) {
      if (!needed || rows.some(row => !row.entry?.value || row.entry.blocked)) return true
      if (!work.begin()) return false
      for (const { sheet, stamp, entry } of rows) sheet.plot(stamp.origin, entry.value, stamp.data)
      for (const row of rows) row.entry = null
      painted.add(index)
      needed = false
      return true
    }
    return { select, update }
  }
  function reset() {
    revision++
    painted.clear()
    for (const sheet of sheets) sheet.reset()
  }
  return { job, reset }
}
