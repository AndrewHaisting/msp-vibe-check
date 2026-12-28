export const targets = {
  startupBytes: 3250000, coldLoadMs: 6500, arrivalMs: 4000,
  frameTimeP99: 17.5, frameTimeMax: 50.1, lateFraction: .002, submitP95: 6, fenceP95: 3,
  pointerP95: 8, pointerMax: 50, callbackP95: { desktop: 45, compact: 85 },
  geometryMiB: { desktop: 80, compact: 40 },
}

export function motionIssues(summary, count) {
  const limits = {
    frameTimeP99: targets.frameTimeP99, frameTimeMax: targets.frameTimeMax,
    lateFrames: Math.floor(count * targets.lateFraction), submitP95: targets.submitP95,
  }
  return exceeded(summary, limits)
}

export function inputIssues(name, { ready, results }) {
  const issues = exceeded({ arrivalMs: ready }, { arrivalMs: targets.arrivalMs })
  for (const { phase, render, next } of results) {
    const excess = exceeded(
      { pointerP95: render.p95, pointerMax: render.max, callbackP95: next.p95 },
      { pointerP95: targets.pointerP95, pointerMax: targets.pointerMax, callbackP95: targets.callbackP95[name] },
    )
    issues.push(...excess.map(issue => phase + ' ' + issue))
  }
  return issues
}

export function exceeded(data, limits) {
  return Object.entries(limits)
    .filter(([key, cap]) => !Number.isFinite(data[key]) || data[key] > cap)
    .map(([key, cap]) => key + ' ' + data[key] + ' exceeds ' + cap)
}
