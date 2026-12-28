import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compareTurns } from '../performance/verdict.mjs'

const turns = values => values.map((p50, pass) => ({
  key: 'bridge', pass, build: pass % 2, arrival: 5 + pass, timing: { p50 },
}))

test('both A/B passes must exceed repeat variation in the same direction', () => {
  const [row] = compareTurns(turns([10, 12, 11, 13]))
  assert.equal(row.signal, 'slower')
  assert.equal(row.deltaMs, 2)
  assert.equal(row.spread, 1)
  assert.equal(row.firstArrivalDeltaMs, 1)
  assert.equal(compareTurns(turns([9, 4, 10, 5]))[0].signal, 'faster')
  assert.equal(compareTurns(turns([10, 12, 14, 15]))[0].signal, 'unclear')
  assert.equal(compareTurns(turns([10, 12, 13, 11]))[0].signal, 'unclear')
})

test('do not compare incomplete or duplicate visits', () => {
  const rows = turns([10, 11, 10, 11])
  assert.throws(() => compareTurns(rows.slice(1)), /Incomplete/)
  assert.throws(() => compareTurns([...rows, rows[1]]), /Duplicate/)
  assert.throws(() => compareTurns(turns([10, 11, 0, 1])), /Invalid/)
})
