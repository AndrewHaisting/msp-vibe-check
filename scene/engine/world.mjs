import { deserialize } from 'node:v8'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { preparePlace, planTiles, buildTile, collect } from './tiles.mjs'

export function publish(write, sources, compose, shared = new Map(), width) {
  const fragments = new Map()
  const large = sources.length > 12
  const records = sources.map(source => {
    const { record, body } = preparePlace(source, shared, width, compose)
    for (const [hash, bytes] of body)
      fragments.set(hash, large ? deflateRawSync(bytes, { level: 1 }) : bytes)
    return record
  })
  const plans = planTiles(records)
  const results = []
  for (const plan of plans.values()) {
    results.push(buildTile(plan, hash => {
      const input = fragments.get(hash)
      return deserialize(large ? inflateRawSync(input) : input)
    }))
    for (const { hash } of plan.layers) fragments.delete(hash)
  }
  return collect(write, records, results)
}
