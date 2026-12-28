export async function unpack(url, embedded, signal) {
  const response = embedded[url]
    ? new Response(Uint8Array.from(atob(embedded[url]), c => c.charCodeAt(0)))
    : await fetch(url, { signal })
  if (!response.ok) throw Error('Scenery download failed ' + response.status)
  const body = response.body.pipeThrough(new DecompressionStream('gzip'), { signal })
  return new Uint8Array(await new Response(body).arrayBuffer())
}

export function pool({ fetch, decode, capacity, inkBudget = 0, concurrency = 6, timeout = 6500, idle = 5000 }) {
  const entries = new Map()
  let pending = 0, memory = 0, peak = 0, received = 0, evicted = 0, epoch = 0

  function want(page, priority) {
    let entry = entries.get(page.url)
    if (!entry) {
      const { data, ...descriptor } = page
      entry = { page: descriptor, data, attempts: 0, priority, retry: 0 }
      entries.set(page.url, entry)
    }
    if (entry.expiry != null) {
      clearTimeout(entry.expiry)
      entry.expiry = null
    }
    entry.priority = entry.epoch === epoch ? Math.min(priority, entry.priority) : priority
    entry.epoch = epoch
    return entry
  }

  function free(entry) {
    clearTimeout(entry.expiry)
    entry.request?.abort()
    if (entry.value) {
      entry.value.dispose?.()
      entry.value = null
      memory -= entry.page.memory
      evicted++
    }
    entries.delete(entry.page.url)
  }

  function begin() {
    epoch++
  }

  async function request(entry) {
    const control = new AbortController()
    entry.request = control
    pending++
    const timer = setTimeout(() => control.abort(), timeout)
    try {
      const data = await fetch(entry.page, control.signal)
      if (entries.get(entry.page.url) !== entry) return
      control.signal.throwIfAborted()
      entry.data = data
      received += entry.page.bytes
    } catch (error) {
      fail(entry, error)
    } finally {
      clearTimeout(timer)
      pending--
      entry.request = null
    }
  }

  function fail(entry, error) {
    entry.error = error.message
    entry.retry = performance.now() + 500 * 2 ** entry.attempts++
    entry.data = null
  }

  function advance(budget = 2) {
    const start = performance.now()
    const wanted = [], spare = []
    for (const entry of entries.values()) {
      if (entry.epoch === epoch) wanted.push(entry)
      else if (entry.value) spare.push(entry)
      else free(entry)
    }
    if (wanted.some(e => !e.value)) wanted.sort((a, b) => a.priority - b.priority)
    if (spare.length && (memory > capacity * .65 || wanted.some(e => e.data))) spare.sort((a, b) => b.epoch - a.epoch)
    let ink = 0, reserved = 0, waiting = 0, failed = 0, skipped = 0, uploads = 0
    for (const entry of wanted) {
      const size = entry.page.memory
      const covered = entry.page.type === 'ink' ? Math.min(size, inkBudget - ink) : 0
      if (reserved + size - covered > capacity) {
        entry.blocked = true
        skipped++
        continue
      }
      entry.blocked = false
      ink += covered
      reserved += size - covered
    }
    const limit = capacity + ink
    for (const entry of wanted)
      if (entry.blocked && (entry.value || entry.data || entry.request)) free(entry)
    for (const entry of wanted) {
      if (entry.blocked) continue
      if (entry.value) continue
      if (entry.attempts >= 3) {
        failed++
        continue
      }
      if (entry.data && (uploads === 0 || performance.now() - start < budget) && uploads < 12) {
        while (memory + entry.page.memory > limit && spare.length) free(spare.pop())
        try {
          entry.value = decode(entry.page, entry.data)
          entry.data = null
          memory += entry.page.memory
          peak = Math.max(peak, memory)
          uploads++
          continue
        } catch (error) {
          fail(entry, error)
        }
      }
      if (!entry.request && !entry.data && pending < concurrency && entry.retry <= start) request(entry)
      waiting++
    }
    while (spare.length && memory > capacity * .65) free(spare.pop())
    for (const entry of spare) entry.expiry ??= setTimeout(() => free(entry), idle)
    return { waiting, failed, skipped, uploads, ink, ...stats() }
  }

  function stats() {
    return { memory, peak, pending, received, evicted, entries: entries.size }
  }

  function retry() {
    for (const entry of entries.values()) {
      entry.attempts = entry.retry = 0
      entry.error = null
    }
  }

  function releaseGraphics() {
    for (const entry of entries.values()) entry.value?.dispose?.()
  }

  return { begin, want, advance, retry, stats, releaseGraphics, clear: () => entries.forEach(free) }
}

export const retention = .7

export function shadowCost(tile, distance, scale) {
  let triangles = tile.shadows
  if (tile.shadowRanges) {
    const threshold = distance * retention
    for (const [radius, count] of tile.shadowRanges)
      if (threshold > radius * scale) triangles -= count
  }
  return triangles
}

export function admission(candidates, limits, scale = Infinity) {
  candidates.sort((a, b) => a.distance - b.distance)
  const admitted = [], shared = new Set()
  let memory = 0, draws = 0, shadows = 0, deferred = 0
  for (const item of candidates) {
    const { tile } = item
    const cost = shadowCost(tile, item.distance, scale)
    let bytes = tile.baseMemory
    for (const [key, size] of tile.shared ?? []) if (shared.has(key)) bytes -= size
    if (memory + bytes > limits.memory || draws + tile.draws > limits.draws || shadows + cost > limits.shadows) {
      deferred++
      continue
    }
    for (const [key] of tile.shared ?? []) shared.add(key)
    memory += bytes
    draws += tile.draws
    shadows += cost
    admitted.push(item)
  }
  return { admitted, deferred, memory, draws, shadows }
}
