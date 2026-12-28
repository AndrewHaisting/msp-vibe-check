import { pack, unpack } from '../geography/encoding.js'

function frontier(count) {
  const start = new Int32Array(count)
  const end = new Int32Array(count)
  const parent = new Int32Array(count).fill(-1)
  function visit(root, b, c) {
    if (b < c) end[b] = c
    else start[c] = b
    parent[b] = parent[c] = root
  }
  return { start, end, parent, visit }
}

function source({ vertices, faces }) {
  return {
    samples: vertices.map(text => unpack(text)),
    indices: faces.map((text, i) => unpack(text, i === 0)),
  }
}

export function compressSurvey(data) {
  const { samples, indices: [a, b, c] } = source(data)
  const { start, end, parent, visit } = frontier(samples[0].length)
  const sizes = [], links = []
  let cursor = 0
  for (let i = 0; i < start.length; i++) {
    const first = cursor, edges = new Map()
    while (a[cursor] === i) {
      const left = i + b[cursor], right = i + c[cursor]
      if (left <= i || right <= i || (cursor > first && b[cursor] < b[cursor - 1]))
        throw Error('Expected survey faces ordered by the first two vertices')
      edges.set(left, right)
      visit(i, left, right)
      cursor++
    }
    const count = cursor - first
    const chain = []
    let previous = start[i]
    while (edges.has(previous)) {
      const next = edges.get(previous)
      edges.delete(previous)
      chain.push(next - i)
      previous = next
    }
    if (chain.length === count && previous === end[i]) {
      sizes.push(count)
      links.push(...chain.slice(0, -1))
    } else {
      sizes.push(-count)
      for (let j = first; j < cursor; j++) links.push(b[j], c[j])
    }
  }
  if (cursor !== a.length) throw Error('Unordered survey')
  const residuals = samples.slice(1).map(column => pack(column.map((v, i) => v - (column[parent[i]] ?? 0))))
  return { envelope: data.envelope, count: cursor, x: data.vertices[0], residuals, fans: pack(sizes), links: pack(links) }
}

export function readSurvey(data) {
  if (data.faces) return source(data)
  const sizes = unpack(data.fans, false), links = unpack(data.links, false)
  const { start, end, parent, visit } = frontier(sizes.length)
  const indices = Array.from({ length: 3 }, () => new Int32Array(data.count))
  const [a, b, c] = indices
  let cursor = 0, face = 0
  for (let i = 0; i < sizes.length; i++) {
    const count = sizes[i], first = face
    let left = start[i] - i
    for (let j = 0; j < Math.abs(count); j++) {
      if (count < 0) left = links[cursor++]
      const right = j === count - 1 ? end[i] - i : links[cursor++]
      visit(i, i + left, i + right)
      a[face] = i
      let k = face++
      while (k > first && b[k - 1] > left) {
        b[k] = b[k - 1]
        c[k] = c[k - 1]
        k--
      }
      b[k] = left
      c[k] = right
      left = right
    }
  }
  const samples = [unpack(data.x)]
  for (const text of data.residuals) {
    const column = unpack(text, false)
    for (let i = 0; i < column.length; i++) if (parent[i] >= 0) column[i] += column[parent[i]]
    samples.push(column)
  }
  return { samples, indices }
}
