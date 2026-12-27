import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loader } from './loader.js'

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

function desk() {
  const sent = [], worker = { postMessage: message => sent.push(message) }
  return { sent, worker, reply: data => worker.onmessage({ data }) }
}

test('the most urgent tiles go first, within the connection limit', () => {
  const { sent, worker } = desk(), stream = loader({ base: '/', workers: [worker], concurrency: 2 })
  for (const [name, urgency] of [['c', 1], ['a', 9], ['b', 5]]) stream.want(name, 10, urgency)
  stream.pump()
  assert.deepEqual(sent.map(m => m.url), ['/a', '/b'])
})

test('patient downloads wait while something urgent is in flight', () => {
  const { sent, worker, reply } = desk(), stream = loader({ base: '/', workers: [worker], concurrency: 4 })
  const ask = () => { stream.want('sharp', 10, 1); stream.want('rough', 10, 50); stream.pump(7) }
  ask()
  assert.deepEqual(sent.map(m => m.url), ['/rough'])
  reply({ id: sent[0].id, content: {} })
  assert.equal(stream.take().key, 'rough')
  stream.want('sharp', 10, 1)
  stream.pump(0)
  assert.equal(sent[1].url, '/sharp')
})

test('a failed download retries on a fresh address and then recovers', async () => {
  const { sent, worker, reply } = desk(), stream = loader({ base: '/', workers: [worker] })
  stream.want('a', 10, 1)
  stream.pump()
  reply({ id: sent[0].id, error: 'offline' })
  stream.want('a', 10, 1)
  stream.pump()
  assert.equal(sent.length, 1)
  await wait(430)
  stream.want('a', 10, 1)
  stream.pump()
  assert.equal(sent[1].url, '/a?retry=1')
  reply({ id: sent[1].id, content: 'tile' })
  assert.deepEqual(stream.take(), { key: 'a', content: 'tile' })
  assert.equal(stream.failing, false)
  assert.equal(stream.pending, 0)
})

test('looking away briefly keeps a download, leaving cancels it', async () => {
  const { sent, worker } = desk(), stream = loader({ base: '/', workers: [worker] })
  stream.want('a', 10, 1)
  stream.pump()
  stream.pump()
  assert.equal(sent.length, 1)
  await wait(1600)
  stream.pump()
  assert.deepEqual(sent[1], { id: sent[0].id, cancel: true })
})
