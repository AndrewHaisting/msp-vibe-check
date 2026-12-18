import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import addFormats from 'ajv-formats'
import * as codex from './adapters/codex.mjs'

// Local adapter flags double as keys in existing private worktree state.
const adapters = { codex }
export const telemetryOptions = { counters: { type: 'string' } }
for (const name of Object.keys(adapters)) telemetryOptions[name] = { type: 'boolean' }

export function startTelemetry(flags) {
  if (flags.counters !== undefined && !flags.counters.trim()) throw Error('Expected a file path for --counters')
  const selected = Object.keys(telemetryOptions).filter(name => flags[name])
  if (!selected.length) return {}
  if (selected.length > 1) throw Error('Choose either --' + selected.join(' or --'))
  const state = flags.counters ? { countersFile: resolve(flags.counters) } : { [selected[0]]: true }
  state.initial = sample(state)
  if (!state.initial) console.error('No initial reading. Run usage and compactions will be unknown.')
  return state
}

// One snapshot per command keeps usage and compactions on the same reading.
function source(state) {
  const { countersFile } = state
  if (!countersFile) {
    const name = Object.keys(adapters).find(key => state[key])
    return adapters[name]
  }
  try {
    const stat = statSync(countersFile)
    if (!stat.isFile() || stat.size > 16384) return null
    const data = JSON.parse(readFileSync(countersFile, 'utf8'))
    if (typeof data?.thread !== 'string' || !data.thread.trim()) return null
    return {
      sample: () => checkpoint(data),
      compactions: initial => initial.thread === data.thread ? data.compactions : null,
    }
  } catch {
    // An incomplete or unavailable snapshot is an unknown reading.
    return null
  }
}

// Keep only IDs and measured counters in private checkpoints. A thread alone
// can identify the source of compactions when token readings are unavailable.
function checkpoint({ thread, response, counts, compactions }) {
  const { inputTokens, cachedInputTokens, outputTokens, reasoningTokens } = counts ?? {}
  const values = [inputTokens, cachedInputTokens, outputTokens]
  if (reasoningTokens != null) values.push(reasoningTokens)
  if (typeof response !== 'string' || !response.trim() ||
      !values.every(n => Number.isSafeInteger(n) && n >= 0) ||
      cachedInputTokens > inputTokens || reasoningTokens > outputTokens)
    return Array.isArray(compactions) ? { thread } : null
  return { thread, response, counts: { inputTokens, cachedInputTokens, outputTokens, reasoningTokens } }
}

export function sample(state) {
  return source(state)?.sample() ?? null
}

const validDateTime = addFormats.get('date-time').validate

function inRun(timestamps, run) {
  if (!Array.isArray(timestamps)) return null
  const start = Date.parse(run.startedAt)
  const end = run.endedAt ? Date.parse(run.endedAt) : Date.now()
  const times = []
  for (const timestamp of timestamps) {
    if (typeof timestamp !== 'string' || !validDateTime(timestamp)) return null
    const time = Date.parse(timestamp)
    if (!Number.isFinite(time)) return null
    if (time >= start && time <= end) times.push(new Date(time).toISOString())
  }
  return times.sort()
}

// Backfill only recovers events. It never takes a new token reading.
export async function runTelemetry(state, run, { finishing = false } = {}) {
  const { initial } = state
  const result = { usage: run.usage, compactions: run.compactions ?? null }
  if (!initial?.thread) return result
  const reader = source(state)
  if (!reader) return result
  if (!run.endedAt || finishing) result.usage ??= delta(initial, reader.sample())
  result.compactions ??= inRun(await reader.compactions(initial, finishing), run)
  return result
}

export function delta(before, after) {
  if (!before?.counts || !after?.counts || before.thread !== after.thread || before.response === after.response) return null
  const usage = { basis: 'measured' }
  for (const key of ['inputTokens', 'cachedInputTokens', 'outputTokens', 'reasoningTokens']) {
    const a = before.counts[key]
    const b = after.counts[key]
    if (key === 'reasoningTokens' && (a == null || b == null)) continue
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < a) return null
    usage[key] = b - a
  }
  if (usage.cachedInputTokens > usage.inputTokens || usage.reasoningTokens > usage.outputTokens) return null
  return usage
}
