import { BufferAttribute, BufferGeometry } from 'three'

export function stations(sections, error = 0.076) {
  const breaks = [0]
  function span(left, right) {
    let worst = error * error,
      split = left
    for (let i = left + 1; i < right; i++) {
      const t = (i - left) / (right - left)
      for (let k = 0; k < 4; k++) {
        const a = sections[left][k],
          b = sections[right][k],
          c = sections[i][k]
        const dx = a[0] + (b[0] - a[0]) * t - c[0]
        const dy = a[1] + (b[1] - a[1]) * t - c[1]
        const dz = a[2] + (b[2] - a[2]) * t - c[2]
        const d = dx * dx + dy * dy + dz * dz
        if (d > worst) {
          worst = d
          split = i
        }
      }
    }
    if (split === left) breaks.push(right)
    else {
      span(left, split)
      span(split, right)
    }
  }
  span(0, sections.length - 1)
  return breaks
}

export function silhouette(geometry, runs) {
  if (!runs.length) return
  const source = geometry.index.array
  let n = source.length
  for (const { stops } of runs) n -= 24 * (stops[stops.length - 1] - stops.length + 1)
  if (n > source.length * 0.84 || source.length - n < 720) return
  const index = new source.constructor(n)
  let cursor = 0,
    head = 0
  function copy(start, stop) {
    index.set(source.subarray(start, stop), head)
    head += stop - start
  }
  for (const { first, stops } of runs) {
    const last = stops[stops.length - 1]
    const start = (first + 1) * 6,
      cap = start + (last - 1) * 24
    copy(cursor, start)
    copy(cap, cap + 6)
    const sides = (i) => start + i * 24 + (i === last - 1 ? 6 : 0)
    for (let i = 1; i < stops.length; i++) {
      const front = sides(stops[i - 1])
      const jump = ((sides(stops[i] - 1) - front) / 6) * 4
      const edge = (front / 6) * 4
      for (let k = 0; k < 24; k++) {
        const vertex = source[front + k]
        index[head++] = vertex + ((vertex - edge) % 4 >= 2 ? jump : 0)
      }
    }
    cursor = cap + 30
  }
  copy(cursor, source.length)
  const proxy = new BufferGeometry()
  for (const [key, attribute] of Object.entries(geometry.attributes)) proxy.setAttribute(key, attribute)
  proxy.setIndex(new BufferAttribute(index, 1))
  geometry.userData.proxy = proxy
  geometry.userData.focus = 0.286
  geometry.userData.mirror = proxy
  geometry.userData.mirrorFocus = 0.131
}
