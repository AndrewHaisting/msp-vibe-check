export function plots() {
  const marks = []
  function add(kind, ...args) {
    if (!args.every(Number.isFinite)) throw Error('Non-finite landscape mark')
    marks.push([marks.length, kind, ...args])
  }
  function clear(a, b, radius) {
    add('clear', a.x, a.z, b.x, b.z, radius)
  }
  function tree(x, y, z, height, width, shrub = false) {
    add('tree', x, z, y, height, width, Number(shrub))
  }
  return { marks, clear, tree, shade: add.bind(null, 'shade'), pool: add.bind(null, 'pool'),
    garden: add.bind(null, 'garden'), grass: add.bind(null, 'grass') }
}
