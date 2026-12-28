export function plots(marks, trace) {
  function add(kind, ...args) {
    if (!args.every(Number.isFinite)) throw Error('Non-finite landscape mark')
    const row = [marks.length, kind, ...args]
    if (kind !== 'shade' && kind !== 'pool' && kind !== 'clear') row.push(trace())
    marks.push(row)
  }
  function clear(a, b, radius) {
    add('clear', a.x, a.z, b.x, b.z, radius)
  }
  function tree(x, y, z, height, width, shrub = false) {
    add('tree', x, z, y, height, width, Number(shrub))
  }
  function margin(index, a, b, half) {
    const radius = Math.max(a.half ?? half, b.half ?? half) + 2.485
    add('margin', (a.x + b.x) / 2, (a.z + b.z) / 2, index, a.x, a.z, b.x, b.z, radius)
  }
  return { clear, tree, margin, shade: add.bind(null, 'shade'), pool: add.bind(null, 'pool'),
    garden: add.bind(null, 'garden'), grass: add.bind(null, 'grass') }
}
