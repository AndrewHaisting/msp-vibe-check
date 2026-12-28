export function compareTurns(samples) {
  const pairs = new Map()
  for (const { pass, build, key, timing, arrival } of samples) {
    if (build !== pass % 2 || !Number.isInteger(pass) || pass < 0 || pass > 3 ||
        !Number.isFinite(timing.p50) || timing.p50 <= 0 || !Number.isFinite(arrival))
      throw Error('Invalid turn sample at ' + key)
    if (!pairs.has(key)) pairs.set(key, [])
    const visits = pairs.get(key)
    if (visits[pass]) throw Error('Duplicate pass at ' + key)
    visits[pass] = { ms: timing.p50, arrival }
  }
  const rows = []
  for (const [key, visits] of pairs) {
    if (visits.filter(Boolean).length !== 4) throw Error('Incomplete turn at ' + key)
    const [a, b, repeatA, repeatB] = visits
    const before = (a.ms + repeatA.ms) / 2, after = (b.ms + repeatB.ms) / 2
    const first = b.ms - a.ms, second = repeatB.ms - repeatA.ms
    const spread = Math.max(Math.abs(repeatA.ms - a.ms), Math.abs(repeatB.ms - b.ms))
    const consistent = Math.sign(first) === Math.sign(second) && Math.min(Math.abs(first), Math.abs(second)) > spread
    rows.push({ key, before, after, deltaMs: after - before, spareMs: 1000 / 60 - after, spread,
      signal: consistent ? first > 0 ? 'slower' : 'faster' : 'unclear',
      firstArrivalDeltaMs: b.arrival - a.arrival, repeatArrivalDeltaMs: repeatB.arrival - repeatA.arrival })
  }
  return rows.sort((a, b) => b.deltaMs - a.deltaMs)
}
