import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fold, unfold } from './pages.js'

const node = (file, low, high, error, rest) => ({ file: file + '.tile', bytes: 12345, error, low, high, triangles: 9, ...rest })

test('a page keeps its tree, and rounded bounds still enclose every part', () => {
  const tree = [
    node('aa', [-10.26, 0.04, -3], [20.31, 9.99, 7], 1.23456, { children: [
      node('bb', [-10.26, 0.04, -3], [1.5, 4, 2], .4, { page: 'cc.json' }),
      node('dd', [1.5, 0.05, 2], [20.31, 9.99, 7], 0),
    ] }),
    node('ee', [40, 0, 40], [50, 5, 50], .2),
  ]
  const [first, second] = unfold(JSON.parse(JSON.stringify(fold(tree))))
  assert.deepEqual([first.file, second.file, ...first.children.map(c => c.file)], ['aa.tile', 'ee.tile', 'bb.tile', 'dd.tile'])
  assert.equal(first.children[0].page, 'cc.json')
  assert.equal(first.children[1].children, undefined)
  assert.equal(first.error, 1.23)
  const check = (read, source) => {
    for (let k = 0; k < 3; k++) {
      assert.ok(read.low[k] <= source.low[k] + 1e-9 && read.low[k] > source.low[k] - .11)
      assert.ok(read.high[k] >= source.high[k] - 1e-9 && read.high[k] < source.high[k] + .11)
    }
    read.children?.forEach((child, i) => check(child, source.children[i]))
  }
  check(first, tree[0])
  check(second, tree[1])
})
