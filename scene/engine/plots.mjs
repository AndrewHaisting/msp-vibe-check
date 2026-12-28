export function plots() {
  const marks = []
  function add(kind, ...args) {
    if (!args.every(Number.isFinite)) throw Error('Non-finite landscape mark')
    marks.push([marks.length, kind, ...args])
  }
  function clear(a, b, radius) {
    add('clear', a.x, a.z, b.x, b.z, radius)
  }
  return { marks, clear, shade: add.bind(null, 'shade'), pool: add.bind(null, 'pool'), garden: add.bind(null, 'garden') }
}
