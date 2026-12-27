import { segmentFrames } from './route.mjs'
import { earthRadius } from '../scene/globe.js'

export const targets = {
  frameTimeP99: 17.5, frameTimeMax: 50, submitP95: 5,
  firstVisitSeconds: 3, returnSeconds: .5, longestGapMs: 50, lapGrowth: 1.1,
  compact: { frameCost: 5, startupBytes: 2_600_000, coldLoadMs: 5000, peakMemory: 110e6 },
  desktop: { frameCost: 10, startupBytes: 3_400_000, coldLoadMs: 6500, peakMemory: 280e6 },
}

const percentile = (values, p) => values[Math.max(0, Math.ceil(p * values.length) - 1)]
const ranked = (frames, key) => frames.map(f => f[key]).filter(Number.isFinite).sort((a, b) => a - b)

export function summarize(frames) {
  const intervals = ranked(frames, 'interval'), gpu = ranked(frames, 'gpu'), submit = ranked(frames, 'submit')
  const peak = key => Math.max(0, ...ranked(frames, key))
  return {
    frameTimeP50: percentile(intervals, .5), frameTimeP99: percentile(intervals, .99), frameTimeMax: intervals.at(-1),
    lateFrames: intervals.filter(ms => ms > 25).length,
    gpuP50: percentile(gpu, .5), gpuP95: percentile(gpu, .95), submitP50: percentile(submit, .5), submitP95: percentile(submit, .95), submitMax: submit.at(-1),
    peakCalls: peak('calls'), peakTriangles: peak('triangles'), peakTextures: peak('textures'), peakPrograms: peak('programs'), peakGeometries: peak('geometries'),
    peakMemory: peak('memory'), framesMissing: frames.filter(f => f.missing > 0).length,
  }
}

export const bySegment = (frames, poses) => Object.fromEntries([...new Set(poses.map(p => p.name))].map(name => {
  const from = poses.findIndex(p => p.name === name)
  return [name, summarize(frames.slice(from, from + segmentFrames))]
}))

export function visibilityIssue(frames, poses) {
  const i = poses.findIndex(({ y }, k) => frames[k].far < Math.max(18000, Math.sqrt(Math.max(0, y) * (2 * earthRadius + Math.max(0, y))) + 1500) - 1e-6)
  return i < 0 ? null : 'reduced visibility at ' + poses[i].name + ' frame ' + i
}

export function assess(name, result) {
  const { summary, loads, costs = {} } = result, budget = { ...targets, ...targets[name] }
  const issues = []
  if (result.compact !== (name === 'compact')) issues.push('wrong profile')
  if (!result.gpu || /swiftshader|llvmpipe|software|lavapipe|^WebKit WebGL$/i.test(result.gpu)) issues.push('hardware GPU unconfirmed')
  for (const key of ['frameTimeP99', 'frameTimeMax', 'submitP95', 'peakMemory']) if (summary[key] > budget[key]) issues.push(`${key} ${Math.round(summary[key] * 10) / 10} over ${budget[key]}`)
  for (const [view, { fastest, calm }] of Object.entries(costs)) if (fastest > budget.frameCost) issues.push(calm ? `${view} costs ${fastest.toFixed(1)} ms over ${budget.frameCost}` : `${view} could not be judged because other programs were using the graphics chip`)
  if (loads) for (const key of ['startupBytes', 'coldLoadMs']) if (loads[key] > budget[key]) issues.push(`${key} ${Math.round(loads[key])} over ${budget[key]}`)
  return issues
}

export function assessTravel(rounds) {
  const issues = [], [first, ...later] = rounds
  first.arrivals.slice(1).forEach(({ clear = Infinity }, i) => { if (clear > targets.firstVisitSeconds) issues.push(`stop ${i + 2} took ${clear.toFixed(1)} s to clear on the first visit`) })
  later.forEach(({ arrivals }, lap) => arrivals.forEach(({ clear = Infinity }, i) => { if (clear > targets.returnSeconds) issues.push(`stop ${i + 1} took ${clear.toFixed(1)} s to clear on lap ${lap + 2}`) }))
  const gap = Math.max(...rounds.flatMap(({ arrivals, flight }) => [...arrivals, flight].map(a => a.gap)))
  if (gap > targets.longestGapMs) issues.push(`longest gap ${gap.toFixed(0)} ms over ${targets.longestGapMs}`)
  for (const [name, read] of [['tiles', r => r.flight.tiles], ['heap', r => r.heap]]) if (later.length > 1 && read(later.at(-1)) > read(later[0]) * targets.lapGrowth) issues.push(`${name} kept growing between laps`)
  return issues
}
