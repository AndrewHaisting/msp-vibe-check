import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { decodeManifest } from '../scene/engine/manifest.js'
import { adjacentRoute } from '../performance/block-route.mjs'
import { block } from '../performance/block.mjs'

test('the neighboring blocks share models but send distinct streets', () => {
  const { catalog, workload } = block(1, { adjacent: true })
  const { sites, packets } = catalog
  assert.equal(sites.length, 4)
  assert.equal(workload.bays, 128)
  assert.ok(workload.compressed > 0)
  const manifests = sites.map(site => decodeManifest(gunzipSync(packets.get(site.url.slice(2)))))
  assert.equal(new Set(manifests.map(({ pages }) => pages.find(p => p.model === 'bulkhead').url)).size, 1)
  assert.equal(new Set(manifests.map(({ pages }) => pages.find(p => !p.model && !p.tier).url)).size, 4)
  assert.equal(workload.compressed, [...packets.values()].reduce((sum, data) => sum + data.length, 0))
  assert.ok(manifests.every(({ pages }) => !pages.some(p => p.sources?.some(file => file.includes('around.js')))))
  const route = adjacentRoute()
  for (const pose of route.filter(p => p.sample && p.name.endsWith('400 m'))) {
    assert.deepEqual(Object.keys(pose.districts), sites.map(site => site.id))
  }
  assert.deepEqual(route[0].districts, route.at(-1).districts)
})
