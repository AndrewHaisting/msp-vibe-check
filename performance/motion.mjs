import { frameStats, timingIssue, visibilityIssue } from './score.mjs'
import { distribution, visit } from './lab.mjs'
import { motionIssues, targets } from './targets.mjs'

export async function fly({ poses, fenceEvery, untilReady }) {
  const { renderer, world, view, display, aim } = window.riverBench
  const { camera } = view, { info } = renderer
  const lens = Math.min(78, 56 / Math.min(1, camera.aspect))
  const tick = () => new Promise(requestAnimationFrame)
  const gl = renderer.getContext()
  renderer.setAnimationLoop(null)
  info.autoReset = false
  const frames = [], syncs = [], fences = []
  const events = []
  let last = {}, first, previous, total = 0
  let now = await tick()
  for (let i = 0; i < poses.length; i++) {
    const { x, y, z, yaw, pitch, fov, night, name } = poses[i]
    const begin = performance.now()
    info.reset()
    camera.position.set(x, y, z)
    aim.yaw = yaw
    view.look(yaw, pitch, fov ?? lens)
    display(now, true)
    world.update(i / 60, night)
    const pending = world.render(camera)
    const submitted = performance.now()
    if (fenceEvery && i % fenceEvery === 0) {
      const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      if (!mark) throw Error('GPU fence unavailable')
      syncs.push({ mark, frame: i, submitted })
    }
    const { calls, triangles } = info.render
    const next = await tick()
    if (!calls || !triangles || gl.isContextLost() || next <= now) throw Error('Invalid frame ' + i)
    const districts = world.districts.mounted
    for (const [site, value] of Object.entries(districts)) {
      if (last[site] !== value && (value || last[site])) events.push({ frame: i, name, site, value, x, y, z })
    }
    last = districts
    const residency = world.districts.stats
    if (previous !== name) first = now
    previous = name
    total += next - now
    frames.push({
      interval: next - now, submit: submitted - begin, calls, triangles, ...info.memory, programs: info.programs.length,
      density: world.fogDensity, far: camera.far, districts, pending, elapsed: next - first,
      deferred: residency?.deferred, memory: residency?.memory, received: residency?.received, evicted: residency?.evicted, skipped: residency?.skipped,
      skippedRequired: residency?.skippedRequired,
    })
    while (syncs.length) {
      const { mark, frame, submitted } = syncs[0]
      const state = gl.clientWaitSync(mark, 0, 0)
      if (state === gl.TIMEOUT_EXPIRED) break
      if (state === gl.WAIT_FAILED) throw Error('GPU poll failed')
      syncs.shift()
      gl.deleteSync(mark)
      fences.push({ frame, delay: i - frame + 1, ms: performance.now() - submitted })
    }
    now = next
    if (untilReady && !pending && (districts[untilReady] || residency?.deferred)) break
    if (untilReady && world.status.state === 'failed') throw Error('Unavailable scenery')
  }
  for (const { mark } of syncs) gl.deleteSync(mark)
  return { frames, events, fences, outstanding: syncs.length, total, lens }
}

export function segments(poses, frames) {
  const rows = []
  for (let start = 0, end; start < poses.length; start = end) {
    const name = poses[start].name
    end = start + 1
    while (end < poses.length && poses[end].name === name) end++
    const part = frames.slice(start, end)
    const { memory, evicted, received } = part.at(-1)
    const stats = frameStats(part)
    const ready = part.findLastIndex(frame => frame.pending)
    rows.push({ name, start, end, ...stats, memory, evicted, received,
      skipped: Math.max(...part.map(frame => frame.skipped ?? 0)),
      settledMs: ready < 0 ? 0 : part[ready + 1]?.elapsed ?? null })
  }
  return rows
}

export function analyze({ frames, fences }, poses) {
  const summary = frameStats(frames)
  const results = segments(poses, frames)
  const issues = motionIssues(summary, frames.length)
  const visibility = visibilityIssue(frames, poses)
  if (visibility) issues.push(visibility)
  if (results.some(row => row.skipped)) issues.push('page budget exhausted')
  const gpuPoll = fences.length ? distribution(fences.map(f => f.delay)) : undefined
  if (gpuPoll?.p95 > targets.fenceP95) issues.push('GPU completion p95 ' + gpuPoll.p95 + ' callbacks')
  return { summary, results, issues, gpuPoll }
}

export function replayIssues(first, retry, poses) {
  const timing = timingIssue(first.frames, retry.frames)
  const stalled = [first, retry].every(run => run.gpuPoll?.p95 > targets.fenceP95)
  const visibility = visibilityIssue(first.frames, poses) || visibilityIssue(retry.frames, poses)
  const skipped = [first, retry].some(run => run.results.some(row => row.skipped))
  return [timing, stalled && 'slow GPU completion twice', visibility, skipped && 'page budget exhausted'].filter(Boolean)
}

export async function flight(server, profile, poses, options = {}) {
  const attempt = async () => {
    const data = await visit(server, profile, page => page.evaluate(fly, { poses, fenceEvery: options.fenceEvery }), options)
    return { ...data, ...analyze(data, poses) }
  }
  const report = await attempt()
  if (options.retry && (report.issues.length || report.summary.lateFrames)) {
    report.retry = await attempt()
    report.issues = replayIssues(report, report.retry, poses)
  }
  return report
}
