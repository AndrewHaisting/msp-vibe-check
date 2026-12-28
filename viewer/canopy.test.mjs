import test from 'node:test'
import assert from 'node:assert/strict'
import { dates, solarPosition } from '../scene/environment/calendar.js'
import { canopyTransmission } from '../scene/library/transmission.js'
import { shadowField } from '../scene/environment/woodland-shade.js'
import { Vector3 } from 'three'

test('a canopy has no false dark voxels for steep light or a reversal along either axis', () => {
  const n = 21, center = (n ** 3 - 1) / 2
  const empty = new Float32Array(n ** 3)
  for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) for (const y of [.25, 1, 2]) {
    const sun = new Vector3(x, y, z).normalize()
    assert.ok(canopyTransmission(empty, n, n, n, sun).every(value => value === 255))
    const density = empty.slice()
    density[center] = 3
    const tex = canopyTransmission(density, n, n, n, sun)
    for (let i = 0; i < density.length; i++) {
      const here = new Vector3(i % n - 10, Math.floor(i / n) % n - 10, Math.floor(i / (n * n)) - 10)
      if (here.dot(sun) > 0) assert.equal(tex[i * 2 + 1], 255)
    }
    assert.ok(tex[2 * (center - n)] < 40)
    assert.equal(tex[2 * (center + n)], 255)
    const stride = 4 * x + 4 * n * y + 4 * z * n * n
    assert.ok(tex[2 * (center - stride) + 1] < 255)
  }
})

test('the center of a distant tree shadow follows each Minneapolis sun direction', () => {
  for (const instant of Object.values(dates)) {
    const sun = solarPosition(instant).direction
    const { tree, map } = shadowField(sun)
    tree(0, 0, 22, 1)
    let x = 0, z = 0, mass = 0
    for (let row = 720; row < 770; row++) for (let col = 1515; col < 1565; col++) {
      const weight = 255 - map.image.data[2 * (row * map.image.width + col) + 1]
      x += (col - 1539.5) * 4 * weight
      z += (row - 745.5) * 4 * weight
      mass += weight
    }
    assert.ok(Math.abs(x / mass + sun.x * 22 * .54 / sun.y) < .2)
    assert.ok(Math.abs(z / mass + sun.z * 22 * .54 / sun.y) < .2)
  }
})

test('sunlight through a test crown follows the same projected ray for each date', () => {
  const n = 41, center = (n ** 3 - 1) / 2
  const density = new Float32Array(n ** 3)
  const at = (x, y, z) => center + x + n * (y + n * z)
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++)
    if (x * x + y * y + z * z <= 9) density[at(x, y, z)] = 2
  for (const instant of Object.values(dates)) {
    const sun = solarPosition(instant).direction
    const tex = canopyTransmission(density, n, n, n, sun)
    let error = 0, slices = 0
    for (let y = -19; y <= -4; y++) {
      const u = y * sun.x / sun.y, v = y * sun.z / sun.y
      if (Math.max(Math.abs(u), Math.abs(v)) > 12) continue
      let cx = 0, cz = 0, mass = 0
      for (let x = -20; x <= 20; x++) for (let z = -20; z <= 20; z++) {
        const weight = 255 - tex[2 * at(x, y, z) + 1]
        mass += weight
        cx += weight * x
        cz += weight * z
      }
      error += Math.hypot(cx / mass - u, cz / mass - v)
      slices++
    }
    assert.ok(error / slices < 1)
  }
})
