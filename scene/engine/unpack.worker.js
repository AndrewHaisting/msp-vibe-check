import { unpack } from './unpack.js'

const open = new Map()

async function download(url, signal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error(response.status + ' for ' + url)
  return response.arrayBuffer()
}

self.onmessage = async ({ data: { id, url, cancel } }) => {
  if (cancel) return open.get(id)?.abort()
  const stop = new AbortController()
  open.set(id, stop)
  try {
    const content = await unpack(await download(url, stop.signal))
    self.postMessage({ id, content }, [content.vertices.buffer, content.indices.buffer, content.plants.buffer, content.lamps.buffer, content.sparks.buffer])
  } catch (error) {
    self.postMessage({ id, error: String(error.message ?? error), aborted: stop.signal.aborted })
  } finally {
    open.delete(id)
  }
}
