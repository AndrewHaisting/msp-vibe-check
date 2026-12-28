import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import terrain from '../scene/river/terrain.json' with { type: 'json' }
import { compressSurvey, readSurvey } from '../scene/river/fans.js'

test('river survey keeps every quantized sample, shoreline opening and face in order', () => {
  const compressed = compressSurvey(terrain)
  assert.deepEqual(readSurvey(compressed), readSurvey(terrain))
  const bytes = data => gzipSync(JSON.stringify(data)).length
  assert.ok(bytes(compressed) < .65 * bytes(terrain))
})
