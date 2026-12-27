import { MeshoptSimplifier } from 'meshoptimizer'
import { stride } from './soup.js'

const creased = .9
const unlit = 128

function sharedBy(count, sameAs) {
  let size = 1
  while (size < count * 2) size *= 2
  const table = new Int32Array(size).fill(-1), leader = new Int32Array(count)
  for (let i = 0; i < count; i++) {
    let slot = sameAs.hash(i) & size - 1
    while (table[slot] >= 0 && !sameAs.equal(table[slot], i)) slot = slot + 1 & size - 1
    if (table[slot] < 0) table[slot] = i
    leader[i] = table[slot]
  }
  return leader
}

function matcher(position, traits, first) {
  const bits = new Uint32Array(position.buffer, position.byteOffset, position.length)
  return {
    hash(i) {
      let h = 2166136261
      for (let k = 0; k < 3; k++) h = Math.imul(h ^ bits[i * 3 + k], 16777619)
      for (let k = first; k < stride; k++) h = Math.imul(h ^ traits[i * stride + k], 16777619)
      return h ^ h >>> 15
    },
    equal(a, b) {
      for (let k = 0; k < 3; k++) if (bits[a * 3 + k] !== bits[b * 3 + k]) return false
      for (let k = first; k < stride; k++) if (traits[a * stride + k] !== traits[b * stride + k]) return false
      return true
    },
  }
}

export function weld({ position, traits, index }) {
  const count = position.length / 3
  const leader = sharedBy(count, matcher(position, traits, 3))
  const flat = new Uint8Array(count), looks = traits.slice()
  const part = (i, k) => traits[i * stride + k] / 127.5 - 1
  for (let i = 0; i < count; i++) {
    const at = leader[i]
    if (part(i, 0) * part(at, 0) + part(i, 1) * part(at, 1) + part(i, 2) * part(at, 2) < creased) flat[at] = 1
  }
  for (let i = 0; i < count; i++) if (flat[i]) looks.fill(unlit, i * stride, i * stride + 3)
  return { position, traits: looks, index: index.map(i => leader[i]) }
}

export function survivors(position, traits, index, kept, tolerance) {
  const count = position.length / 3
  const parent = sharedBy(count, matcher(position, traits, stride))
  const root = i => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = root(index[i])
    parent[root(index[i + 1])] = a
    parent[root(index[i + 2])] = root(a)
  }
  const alive = new Uint8Array(count)
  for (const i of kept) alive[root(i)] = 1
  const lost = []
  for (let i = 0; i < index.length; i += 3) if (!alive[root(index[i])]) lost.push(index[i], index[i + 1], index[i + 2])
  if (!lost.length) return new Uint32Array()
  return MeshoptSimplifier.simplifySloppy(Uint32Array.from(lost), position, 3, null, 0, tolerance)[0]
}
