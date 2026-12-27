import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mason, Soup } from '../compile/soup.js'
import { PETAL } from './finishes.js'
import { models, thinning } from './plants.js'

function flower(order) {
  const soup = new Soup()
  models.daisy.grow(mason(soup), soup, 5, thinning[order], order)
  return soup
}

test('flowers keep their height and place as detail drops', () => {
  const middle = order => {
    const soup = flower(order), sum = [0, 0, 0]
    let n = 0
    for (let i = 0; i < soup.vertices; i++) if (soup.traits[i * 12 + 8] === PETAL) {
      for (let k = 0; k < 3; k++) sum[k] += soup.position[i * 3 + k]
      n++
    }
    return sum.map(v => v / n)
  }
  const near = middle(0)
  for (const order of [1, 2]) assert.ok(Math.hypot(...middle(order).map((v, k) => v - near[k])) < .03, `level ${order}`)
})
