// Rebuild after changing a span or building. The detail layer resolves
// gaps in the open lattice surrounding the tracks on three steel spans.
import { study, triangles } from './geometry.mjs'
import { pointAt, length } from '../river/course.js'
import { gzipSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'

// Guided flights can start anywhere within 460 m of the channel and
// try lateral escapes extending another 81 m. Keep a margin around that
// area. Individual window setbacks kilometres inland cannot obstruct it.
const vicinity = new Set()
for (let d = 0; d <= length + 12; d += 12) {
  const { x, z } = pointAt(d)
  for (let j = -9; j <= 9; j++)
    for (let i = -9; i <= 9; i++)
      vicinity.add((Math.floor(z / 64) + j) * 512 + Math.floor(x / 64) + i)
}

function field(scene, size, pad, fine = false) {
  const columns = new Map()

  const key = (x, z) => z * 65536 + x
  const index = (x) => Math.floor(x / size)
  function add(x, z, y, h) {
    if (!vicinity.has(Math.floor(z * size / 64) * 512 + Math.floor(x * size / 64))) return
    const k = key(x, z)
    let arr = columns.get(k)
    if (!arr) columns.set(k, (arr = []))
    let a = Math.floor(y * 2),
      b = Math.ceil(h * 2)
    let i = 0
    while (i < arr.length && arr[i + 1] < a - 3) i += 2
    let j = i
    while (j < arr.length && arr[j] <= b + 3) {
      a = Math.min(a, arr[j])
      b = Math.max(b, arr[j + 1])
      j += 2
    }
    if (j === i + 2) {
      arr[i] = a
      arr[i + 1] = b
    } else arr.splice(i, j - i, a, b)
  }
  // Clip at the edges of the grid square before bounding in Y. A sloping
  // cable or arch rib can span several hundred metres in one triangle.
  function clip(poly, axis, edge, sign) {
    let p = poly.at(-1)
    let before = (p[axis] - edge) * sign
    const out = []
    for (const q of poly) {
      const now = (q[axis] - edge) * sign
      if (before < 0 !== now < 0) out.push(p.clone().lerp(q, before / (before - now)))
      if (now >= 0) out.push(q)
      p = q
      before = now
    }
    return out
  }
  function project(a, b, c, name) {
    if (fine && !/^(BNSF North|Nicollet Island · Baltimore|Short Line)/.test(name)) return
    const x0 = index(Math.min(a.x, b.x, c.x) - pad),
      x1 = index(Math.max(a.x, b.x, c.x) + pad)
    const z0 = index(Math.min(a.z, b.z, c.z) - pad),
      z1 = index(Math.max(a.z, b.z, c.z) + pad)
    if (x0 === x1 && z0 === z1) return add(x0, z0, Math.min(a.y, b.y, c.y), Math.max(a.y, b.y, c.y))
    const tri = [a, b, c]
    for (let z = z0; z <= z1; z++) {
      let q = z0 === z1 ? tri : clip(clip(tri, 'z', z * size - pad, 1), 'z', (z + 1) * size + pad, -1)
      let l = x1,
        r = x0
      for (const p of q) {
        l = Math.min(l, index(p.x - pad))
        r = Math.max(r, index(p.x + pad))
      }
      for (let x = l; x <= r; x++) {
        const poly = l === r ? q : clip(clip(q, 'x', x * size - pad, 1), 'x', (x + 1) * size + pad, -1)
        let y = Infinity,
          h = -Infinity
        for (const p of poly) {
          y = Math.min(y, p.y)
          h = Math.max(h, p.y)
        }
        if (y <= h) add(x, z, y, h)
      }
    }
  }
  triangles(scene, project)
  // Coalesce columns with the same clearances on each scan line.
  const lines = []
  let first, end, last
  const same = (a, b) => a.length === b.length && a.every((v, i) => b[i] === v)
  for (const k of [...columns.keys()].sort((a, b) => a - b)) {
    const bounds = columns.get(k)
    if (k !== end || !same(last, bounds)) {
      if (last) lines.push([first, end - first, ...last])
      first = k
      last = bounds
    }
    end = k + 1
  }
  if (last) lines.push([first, end - first, ...last])
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  let bytes = ''
  function emit(n) {
    let word = (n << 1) ^ (n >> 31)
    while (word >= 32) {
      bytes += alpha[32 + (word & 31)]
      word >>>= 5
    }
    bytes += alpha[word]
  }
  let prev = 0,
    low = 0,
    high = 0
  for (const [k, n, a, b, ...rest] of lines) {
    emit(k - prev)
    emit(rest.length ? -n : n)
    emit(a - low)
    emit(b - high)
    if (rest.length) {
      emit(rest.length / 2)
      for (const v of rest) emit(v)
    }
    prev = k + n
    low = a
    high = b
  }

  console.log(size, 'm grid', columns.size, 'cells', lines.length, 'runs')
  return bytes
}
const { scene } = await study(false)
const json = JSON.stringify({ wide: field(scene, 2, 0.19), detail: field(scene, 0.5, 0.061, true) })
console.log(json.length, 'bytes', gzipSync(json).length, 'gzip')
const file = new URL('../river/clearance.json', import.meta.url)
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== json) throw new Error('Rebuild with node scene/tools/headroom.mjs')
} else writeFileSync(file, json)
