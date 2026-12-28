export async function unpack(url, embedded, signal) {
  const response = embedded[url]
    ? new Response(Uint8Array.from(atob(embedded[url]), c => c.charCodeAt(0)))
    : await fetch(url, { signal })
  if (!response.ok) throw Error('Scenery download failed ' + response.status)
  const body = response.body.pipeThrough(new DecompressionStream('gzip'), { signal })
  return new Uint8Array(await new Response(body).arrayBuffer())
}

export function tileBudget(compact, residentBytes, streamedMiB = 0) {
  const mib = 1024 ** 2
  const pages = {
    memory: (streamedMiB || (compact ? 40 : 80)) * mib,
    draws: compact ? 260 : 420,
    shadows: compact ? 650000 : 1200000,
  }
  const limits = {
    memory: (compact ? 132 : 175) * mib,
    draws: compact ? 662 : 846,
    shadows: compact ? 2050000 : 3750000,
  }
  if (streamedMiB) limits.memory = Math.min(limits.memory, residentBytes + pages.memory)
  const capacity = Math.max(0, limits.memory - residentBytes)
  return { pages, limits, capacity, inkBudget: 20 * mib, detailReserve: compact ? pages.memory / 16 : 0 }
}

export function retainedResource(entry, key, build) {
  entry.retained ??= new Map()
  if (!entry.retained.has(key)) entry.retained.set(key, build())
  return entry.retained.get(key)
}

export function pool({ fetch, decode, capacity, inkBudget = 0, concurrency = 6, windowBytes = 160 * 1024, timeout = 6500, idle = 5000 }) {
  const entries = new Map(), included = new WeakMap()
  const queued = []
  let pending = 0, pendingBytes = 0, memory = 0, peak = 0, received = 0, evicted = 0, epoch = 0

  function want(page, priority, tier = page.tier) {
    let entry = page.slot != null && included.get(page)
    if (entry) {
      if (!entry.value && entry.epoch !== epoch) queued.push(entry)
    } else entry = entries.get(page.url)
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
    entry.required = !tier || entry.epoch === epoch && entry.required
    entry.epoch = epoch
    return entry
  }

  function ownMeshes(entry) {
    entry.meshes = []
    for (const part of entry.value) for (const page of part.pages) {
      if (page.slot == null) continue
      const data = new Uint8Array(page.data)
      if (page.tier) {
        page.data = data
      } else {
        const mesh = { page, data, tile: entry, attempts: 0 }
        page.data = null
        included.set(page, mesh)
        entry.meshes.push(mesh)
      }
    }
  }

  function release(entry) {
    for (const item of entry.retained?.values() ?? []) item.dispose()
    entry.retained = undefined
    entry.value?.dispose?.()
    for (const mesh of entry.meshes ?? []) mesh.value?.dispose?.()
  }

  function free(entry) {
    clearTimeout(entry.expiry)
    entry.request?.abort()
    if (entry.value) {
      release(entry)
      for (const mesh of entry.meshes ?? []) {
        mesh.value = mesh.data = null
        included.delete(mesh.page)
      }
      entry.value = null
      memory -= entry.page.memory
      evicted++
    }
    entries.delete(entry.page.url)
  }

  function begin() {
    epoch++
    queued.length = 0
  }

  async function request(entry) {
    const control = new AbortController()
    entry.request = control
    pending++
    pendingBytes += entry.page.bytes ?? 0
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
      pendingBytes -= entry.page.bytes ?? 0
      entry.request = null
    }
  }

  function fail(entry, error) {
    entry.error = error.message
    entry.retry = performance.now() + 500 * 2 ** entry.attempts++
    entry.data = null
  }

  function advance(budget = 2, opening) {
    const start = performance.now()
    const wanted = queued.slice(), spare = []
    let retained = 0
    for (const entry of entries.values()) {
      if (entry.retained) retained += entry.page.memory
      if (entry.epoch === epoch) wanted.push(entry)
      else if (entry.value) spare.push(entry)
      else free(entry)
    }
    if (wanted.some(e => !e.value)) wanted.sort((a, b) => a.priority - b.priority)
    if (spare.length) spare.sort((a, b) => Number(Boolean(b.retained)) - Number(Boolean(a.retained)) || b.epoch - a.epoch)
    let ink = 0, reserved = 0, waiting = 0, failed = 0, skipped = 0, skippedRequired = 0, uploads = 0
    for (const entry of wanted) {
      if (entry.tile) continue
      const size = entry.page.memory
      const covered = entry.page.type === 'ink' ? Math.min(size, inkBudget - ink) : 0
      if (reserved + size - covered > capacity) {
        entry.blocked = true
        skipped++
        if (entry.required) skippedRequired++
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
      if (entry.blocked || entry.tile?.blocked) continue
      if (entry.value) continue
      if (entry.attempts >= 3) {
        failed++
        continue
      }
      entry.data ??= opening?.get(entry.page.url)
      if (entry.data && (uploads === 0 || performance.now() - start < budget) && (opening || uploads < 12)) {
        const cost = entry.tile ? 0 : entry.page.memory
        while (memory + cost > limit && spare.length) free(spare.pop())
        try {
          entry.value = decode(entry.page, entry.data)
          entry.data = null
          if (entry.page.type === 'tile') ownMeshes(entry)
          memory += cost
          peak = Math.max(peak, memory)
          uploads++
          continue
        } catch (error) {
          entry.value = null
          if (entry.tile) {
            entry.error = error.message
            entry.attempts = 3
            failed++
            continue
          }
          fail(entry, error)
        }
      }
      if (!opening && !entry.request && !entry.data && pending < concurrency && entry.retry <= start &&
          (!pending || pendingBytes + (entry.page.bytes ?? 0) <= windowBytes)) request(entry)
      waiting++
    }
    const idleLimit = Math.min(limit, retained + capacity * .65)
    while (spare.length && memory > idleLimit) free(spare.pop())
    for (const entry of spare) if (!entry.retained) entry.expiry ??= setTimeout(() => free(entry), idle)
    return { waiting, failed, skipped, skippedRequired, uploads, ink, ...stats() }
  }

  function inventory() {
    const counts = { retained: 0, retainedBytes: 0, materials: 0, active: 0, idle: 0 }
    for (const entry of entries.values()) {
      if (entry.retained) {
        counts.retained++
        counts.retainedBytes += entry.page.memory
      } else if (entry.page.type === 'material') counts.materials++
      else if (entry.epoch === epoch) counts.active++
      else counts.idle++
    }
    return counts
  }

  function stats() {
    return { memory, peak, pending, received, evicted, entries: entries.size }
  }

  function retry() {
    for (const entry of entries.values()) {
      entry.attempts = entry.retry = 0
      entry.error = null
      if (entry.meshes?.some(mesh => mesh.error)) free(entry)
    }
  }

  function releaseGraphics() {
    for (const entry of entries.values()) release(entry)
  }

  return { begin, want, advance, retry, stats, inventory, releaseGraphics, clear: () => entries.forEach(free) }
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
  const rank = ({ distance, tile }) => distance / (tile.hold ?? 1)
  candidates.sort((a, b) => rank(a) - rank(b))
  const admitted = [], shared = new Set()
  let memory = 0, draws = 0, shadows = 0, deferred = 0, reserved = 0
  for (const item of candidates) {
    const { tile } = item
    const cost = shadowCost(tile, item.distance, scale)
    let bytes = tile.baseMemory
    for (const [key, size] of tile.shared ?? []) if (shared.has(key)) bytes -= size
    if (memory + bytes > limits.memory || draws + tile.draws + reserved > limits.draws || shadows + cost > limits.shadows) {
      deferred++
      continue
    }
    for (const [key] of tile.shared ?? []) shared.add(key)
    memory += bytes
    draws += tile.draws
    if (tile.extras && item.distance < 64 * scale)
      reserved = Math.min(limits.extras ?? 0, reserved + tile.extras, limits.draws - draws)
    shadows += cost
    admitted.push(item)
  }
  return { admitted, deferred, memory, draws, shadows }
}
