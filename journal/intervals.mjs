import { delta, sample, subtractUsage } from './telemetry.mjs'
import { validateUsage } from './validate.mjs'

export function savedInterval(entry, pending) {
  const list = pending.research ? entry.research : entry.decisions
  return list.find(item => item.startedAt === pending.startedAt && item.timeBasis === 'measured')
}

export function closeInterval(state, saved) {
  const { parent, counters } = state.pending
  if (!parent) {
    delete state.pending
    return
  }
  if (saved) {
    // Only completed nested studies share this decision's counter window.
    // A citation can refer to a different interval or even another run.
    parent.studyIds ??= []
    parent.studyIds.push(saved.id)
    if (parent.counters && counters) {
      const start = parent.counters
      if (counters.thread !== start.thread || !subtractUsage(counters.counts, start.counts)) parent.counters = null
    }
  }
  state.pending = parent
}

export function intervalUsage(state, research, supplied) {
  const { counters, studyIds } = state.pending
  let usage = supplied ?? delta(counters, sample(state))
  if (!studyIds) return usage
  if (supplied != null) validateUsage(supplied)
  for (const id of studyIds) {
    const study = research.find(s => s.id === id)
    usage = subtractUsage(usage, study?.usage)
  }
  return usage
}
