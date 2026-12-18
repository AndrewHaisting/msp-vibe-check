import { createInterface } from 'node:readline'
import { createReadStream, closeSync, fstatSync, openSync, readSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

// Match only the opted-in thread. Never copy conversation text into state.
function rollout(thread) {
  if (!thread || !/^[a-f\d-]+$/i.test(thread)) return
  const home = process.env.CODEX_HOME || join(homedir(), '.codex')
  return find(join(home, 'sessions'), thread)
}

function find(dir, thread, depth = 0) {
  const entries = readdirSync(dir, { withFileTypes: true }).reverse()
  for (const entry of entries) {
    if (depth === 3 && entry.isFile() && entry.name.startsWith('rollout-') &&
        entry.name.endsWith('-' + thread + '.jsonl')) return join(dir, entry.name)
    if (depth < 3 && entry.isDirectory() && /^\d+$/.test(entry.name)) {
      const path = find(join(dir, entry.name), thread, depth + 1)
      if (path) return path
    }
  }
}

// The counter tail can miss earlier events. Require the launch checkpoint so a
// truncated log cannot turn missing history into an observed zero.
export async function compactions({ thread, response }, finishing) {
  if (!response || (finishing && thread !== process.env.CODEX_THREAD_ID)) return null
  try {
    const file = rollout(thread)
    if (!file) return null
    const times = []
    let checkpoint = false
    const lines = createInterface({ input: createReadStream(file), crlfDelay: Infinity })
    for await (const line of lines) {
      const { type, timestamp, payload } = JSON.parse(line)
      if (type === 'token_usage_record' && payload?.thread_id === thread && payload.response_id === response)
        checkpoint = true
      if (type === 'compacted') times.push(timestamp)
    }
    return checkpoint ? times : null
  } catch {
    return null
  }
}

export function sample() {
  const thread = process.env.CODEX_THREAD_ID
  let fd
  try {
    const file = rollout(thread)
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
