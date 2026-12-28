import { unpack } from './pool.js'

export function openingRecords(bytes) {
  if (bytes.length < 6) throw Error('Truncated opening packet')
  const prefix = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true)
  let offset = 4 + prefix
  if (offset > bytes.length) throw Error('Truncated opening directory')
  const table = JSON.parse(new TextDecoder().decode(bytes.subarray(4, offset)))
  if (!Array.isArray(table) || !table.length) throw Error('Invalid opening directory')
  const resources = new Map()
  for (const [url, length] of table) {
    if (typeof url !== 'string' || !url.length || resources.has(url)) throw Error('Invalid opening resource')
    if (!Number.isSafeInteger(length) || length <= 0 || offset + length > bytes.length) throw Error('Invalid opening packet')
    resources.set(url, new Uint8Array(bytes.subarray(offset, offset + length)))
    offset += length
  }
  if (offset !== bytes.length) throw Error('Invalid opening packet length')
  return resources
}

export async function openingAssets(url, embedded) {
  if (!url) return
  try {
    if (Array.isArray(url)) {
      const pairs = await Promise.all(url.map(async key => [key, await unpack(key, embedded)]))
      return new Map(pairs)
    }
    return openingRecords(await unpack(url, embedded, AbortSignal.timeout(6500)))
  } catch {
    return null
  }
}
