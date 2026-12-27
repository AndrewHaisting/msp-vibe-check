const graceMs = 1500
const patience = [400, 1200, 3000, 8000, 15000]

export function loader({ base, workers, concurrency = 8 }) {
  const jobs = new Map(), active = new Map(), ready = []
  let next = 0, failures = 0, downloaded = 0
  for (const worker of workers) worker.onmessage = ({ data: { id, content, error, aborted } }) => {
    const job = active.get(id)
    if (!job) return
    active.delete(id)
    if (aborted) return jobs.delete(job.key)
    if (error) {
      failures++
      job.tries++
      job.waitUntil = performance.now() + patience[Math.min(job.tries - 1, patience.length - 1)]
      job.id = undefined
      return
    }
    failures = 0
    downloaded += job.bytes
    jobs.delete(job.key)
    ready.push({ key: job.key, content })
  }

  function want(key, bytes, urgency) {
    let job = jobs.get(key)
    if (!job) jobs.set(key, job = { key, bytes, tries: 0, waitUntil: 0 })
    job.urgency = job.wanted ? Math.max(job.urgency, urgency) : urgency
    job.wanted = true
    job.wantedAt = performance.now()
  }

  function pump(least = 0) {
    const now = performance.now()
    const idle = []
    for (const job of jobs.values()) {
      if (!job.wanted) {
        if (job.id === undefined) jobs.delete(job.key)
        else if (!job.cancelled && now - job.wantedAt > graceMs) {
          job.cancelled = true
          job.worker.postMessage({ id: job.id, cancel: true })
        }
      } else if (job.id === undefined && job.waitUntil <= now) idle.push(job)
      job.wanted = false
    }
    if (active.size >= concurrency || !idle.length) return
    idle.sort((a, b) => b.urgency - a.urgency)
    const patient = idle.findIndex(job => job.urgency < least)
    if (patient >= 0 && (patient || active.size)) idle.length = patient
    for (const job of idle.slice(0, concurrency - active.size)) {
      job.id = next++
      job.worker = workers[job.id % workers.length]
      active.set(job.id, job)
      job.worker.postMessage({ id: job.id, url: base + job.key + (job.tries ? '?retry=' + job.tries : '') })
    }
  }

  return {
    want, pump,
    take: () => ready.shift(),
    get pending() { return jobs.size + ready.length },
    get failing() { return failures > 2 },
    get downloaded() { return downloaded },
  }
}
