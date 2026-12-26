import { delta, sample } from './telemetry.mjs'
import { validCounts } from './usage.mjs'

export function savedInterval(entry, pending) {
  const list = pending.research ? entry.research : entry.decisions
  return list.find(item => item.startedAt === pending.startedAt && item.timeBasis === 'measured')
}

export function checkpoint(state) {
  const reading = sample(state)
  if (!validCounts(reading?.counts)) return null
  const decision = state.pending?.parent ?? state.pending
  if (decision?.counters && !decision.research) {
    const last = decision.latest ?? decision.counters
    const repeated = reading.thread === last.thread && reading.response === last.response &&
      Object.keys(last.counts).every(key => reading.counts[key] === last.counts[key])
    if (!repeated && !delta(last, reading)) decision.counters = null
    else decision.latest = reading
  }
  return reading
}

export function closeInterval(state) {
  if (state.pending.parent) state.pending = state.pending.parent
  else delete state.pending
}
