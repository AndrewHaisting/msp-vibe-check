import { exceeded, motionIssues, targets } from './targets.mjs'
import { segmentFrames } from './route.mjs'
import { earthRadius } from '../scene/globe.js'

export function visibilityIssue(frames, poses) {
  for (const [i, { y, night, name, districts }] of poses.entries()) {
    const height = Math.max(0, y)
    const density = (night ? .00119 : .00096) / (1 + (height / 62) ** 2) + .00006 / (1 + (height / 2500) ** 2)
    const far = Math.max(18000, Math.sqrt(height * (2 * earthRadius + height)) + 1500)
    const frame = frames[i]
    for (const [id, expected] of Object.entries(districts ?? {})) {
      if (frame?.districts?.[id] !== expected)
        return 'expected ' + id + (expected ? ' loaded' : ' released') + ' at ' + name + ' frame ' + i
    }
    if (!(frame?.density >= 0 && frame.density <= density + 1e-12 && frame.far >= far))
      return 'reduced visibility at ' + name + ' frame ' + i
  }
  return null
}

export function frameStats(frames) {
  const peak = key => Math.max(...frames.map(frame => frame[key]))
  const sorted = key => frames.map(frame => frame[key]).sort((a, b) => a - b)
  const percentile = (values, p) => values[Math.ceil(p * frames.length) - 1]
  const times = sorted('interval')
  const worst = frames.find(frame => frame.interval === times.at(-1))
  return {
    frameTimeP50: percentile(times, .5), frameTimeP95: percentile(times, .95),
    frameTimeP99: percentile(times, .99), frameTimeMax: worst.interval,
    worstDrawCalls: worst.calls, worstTriangles: worst.triangles,
    peakCalls: peak('calls'), peakTriangles: peak('triangles'), peakTextures: peak('textures'),
    peakPrograms: peak('programs'), peakGeometries: peak('geometries'),
    submitP95: percentile(sorted('submit'), .95), lateFrames: times.filter(ms => ms > 25).length,
  }
}

export function summarize(frames, poses, loads, sizes) {
  if (!frames.length || frames.length !== poses.length) throw Error('Incomplete replay')
  const totals = loads.map(({ transfers }) => {
    if (transfers[0]?.path !== '/' || transfers[0].bytes !== sizes.gzip) throw Error('Missing or mismatched startup HTML')
    return transfers.reduce((sum, transfer) => sum + transfer.bytes, 0)
  })
  return {
    bundleBytesRaw: sizes.raw, bundleBytesGzip: sizes.gzip,
    startupBytes: Math.max(...totals), coldLoadMs: loads.at(-1).ms,
    ...frameStats(frames),
  }
}

const limits = {
  compact: { width: 560, height: 1113 },
  desktop: { width: 2190, height: 1369 },
}

export function assess(name, data, summary) {
  const { width, height } = limits[name]
  const issues = []
  if (data.compact !== (name === 'compact') || data.width !== width || data.height !== height)
    issues.push('wrong tier or drawing resolution')
  if (!data.gpu || /swiftshader|llvmpipe|software|lavapipe|^WebKit WebGL$/i.test(data.gpu))
    issues.push('hardware GPU unconfirmed')
  issues.push(...exceeded(summary, { startupBytes: targets.startupBytes, coldLoadMs: targets.coldLoadMs }))
  return issues
}

export function needsReplay(frames) {
  return motionIssues(frameStats(frames), frames.length).length > 0 || frames.some(f => f.interval > 25)
}

export function timingIssue(frames, retry) {
  if (retry.length !== frames.length) return 'incomplete timing retry'
  const misses = set => motionIssues(frameStats(set), set.length)
  const first = misses(frames)
  const second = misses(retry)
  if (first.length && second.length) return 'missed timing twice (' + first.join(', ') + ' / ' + second.join(', ') + ')'
  const index = frames.findIndex((f, i) => f.interval > 25 &&
    retry.slice(Math.max(0, i - 2), i + 3).some(other => other.interval > 25))
  return index < 0 ? null : 'repeated stall near frame ' + index
}

export function compare(base, report) {
  const warnings = []
  if (base.version !== report.version || base.chrome !== report.chrome || JSON.stringify(base.host) !== JSON.stringify(report.host) ||
      JSON.stringify(base.poses) !== JSON.stringify(report.poses))
    return ['Comparison skipped. Different benchmark version, browser, host or route']
  for (const [name, current] of Object.entries(report.results)) {
    const prior = base.results[name]
    if (prior.gpu !== current.gpu || prior.fov !== current.fov || prior.frames.length !== current.frames.length)
      return ['Comparison skipped. Different GPU, lens or frame count']
    for (const key of ['peakTextures', 'peakGeometries', 'peakPrograms']) {
      if (current.summary[key] > prior.summary[key] * 1.1) warnings.push(name + ' ' + key + ' grew over 10%')
    }
    for (let i = 0; i < report.poses.length; i += segmentFrames) {
      const segment = report.poses[i].name
      const stats = data => frameStats(data.frames.slice(i, i + segmentFrames))
      const before = stats(prior)
      const after = stats(current)
      for (const key of ['peakCalls', 'peakTriangles']) {
        if (after[key] > before[key] * 1.1) warnings.push(name + ' ' + segment + ' ' + key + ' ' + before[key] + ' → ' + after[key])
      }
    }
  }
  return warnings
}
