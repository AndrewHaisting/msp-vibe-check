import { createInterface } from 'node:readline'
import { createReadStream, closeSync, fstatSync, openSync, readSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

// Match only the opted-in thread. Never copy conversation text into state.
function rollout(dir, thread, depth = 0) {
  const entries = readdirSync(dir, { withFileTypes: true }).reverse()
  for (const entry of entries) {
    if (depth === 3 && entry.isFile() && entry.name.startsWith('rollout-') &&
        entry.name.endsWith('-' + thread + '.jsonl')) return join(dir, entry.name)
    if (depth < 3 && entry.isDirectory() && /^\d+$/.test(entry.name)) {
      const path = rollout(join(dir, entry.name), thread, depth + 1)
      if (path) return path
    }
  }
}

// Compactions are discrete events. The token reader's tail can miss earlier ones.
// Require the original counter checkpoint so a missing start cannot look like zero.
export async function compactions(state, run) {
  const { thread, response } = state.initial ?? {}
  if (!state.codex || !thread || !response || !/^[a-f\d-]+$/i.test(thread)) return null
  const start = Date.parse(run.startedAt)
  const end = run.endedAt ? Date.parse(run.endedAt) : Date.now()
  const home = process.env.CODEX_HOME || join(homedir(), '.codex')
  try {
    const file = rollout(join(home, 'sessions'), thread)
    if (!file) return null
    const times = []
    let checkpoint = false
    const lines = createInterface({ input: createReadStream(file), crlfDelay: Infinity })
    for await (const line of lines) {
      const { type, timestamp, payload } = JSON.parse(line)
      if (type === 'token_usage_record' && payload?.thread_id === thread && payload.response_id === response)
        checkpoint = true
      if (type !== 'compacted') continue
      const time = Date.parse(timestamp)
      if (typeof timestamp !== 'string' || !Number.isFinite(time)) return null
      if (time >= start && time <= end) times.push(new Date(time).toISOString())
    }
    return checkpoint ? times.sort() : null
  } catch {
    // Absent, unreadable or partial logs leave the count unknown.
    return null
  }
}

export function sample({ codex, countersFile }) {
  if (countersFile) {
    try {
      const stat = statSync(countersFile)
      if (!stat.isFile() || stat.size > 16384) return null
      const { thread, response, counts } = JSON.parse(readFileSync(countersFile, 'utf8'))
      if (![thread, response].every(id => typeof id === 'string' && id.trim())) return null
      const { inputTokens, cachedInputTokens, outputTokens, reasoningTokens } = counts
      const values = [inputTokens, cachedInputTokens, outputTokens]
      if (reasoningTokens != null) values.push(reasoningTokens)
      if (!values.every(n => Number.isSafeInteger(n) && n >= 0) ||
          cachedInputTokens > inputTokens || reasoningTokens > outputTokens) return null
      return { thread, response, counts: { inputTokens, cachedInputTokens, outputTokens, reasoningTokens } }
    } catch {
      return null
    }
  }
  if (!codex) return null
  const thread = process.env.CODEX_THREAD_ID
  if (!thread || !/^[a-f\d-]+$/i.test(thread)) return null
  const home = process.env.CODEX_HOME || join(homedir(), '.codex')
  let fd
  try {
    const file = rollout(join(home, 'sessions'), thread)
    if (!file) return null
    fd = openSync(file, 'r')
    const { size } = fstatSync(fd)
    const tail = Buffer.alloc(Math.min(size, 4 * 1024 * 1024))
    readSync(fd, tail, 0, tail.length, size - tail.length)
    for (const line of tail.toString().split('\n').reverse()) {
      if (!line.includes('token_usage_record')) continue
      const { type, payload } = JSON.parse(line)
      if (type !== 'token_usage_record' || payload.thread_id !== thread) continue
      const t = payload.thread_token_usage
      if (!t || !payload.response_id) return null
      return { thread, response: payload.response_id, counts: {
        inputTokens: t.input_tokens, cachedInputTokens: t.cached_input_tokens,
        outputTokens: t.output_tokens, reasoningTokens: t.reasoning_output_tokens,
      } }
    }
  } catch {
    // Missing, partial or unrecognized telemetry leaves the interval unattributed.
  } finally {
    if (fd !== undefined) closeSync(fd)
  }
  return null
}

export function delta(before, after) {
  if (!before || !after || before.thread !== after.thread || before.response === after.response) return null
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
