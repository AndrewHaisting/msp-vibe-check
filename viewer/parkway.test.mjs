import test from 'node:test'
import assert from 'node:assert/strict'
import { bend, drift, grade, end, tilt } from '../scene/alignment.js'
import { paths, cutPaths } from '../scene/parkway/links.js'
import { constrain, camera, nearPlane } from '../scene/navigation.js'
import {
  start, junction, walkY, walkZ, edgeZ, inlandZ, trailWest, trailEast,
  roadHalf, roadZ, landY, eyeHeight, median, quayEnd, basinZ, shelfY, last,
} from '../scene/parkway/profile.js'

test('the west approach changes grade continuously and clears the parkway', () => {
  const epsilon = .001
  const derivative = (f, z) => (f(z + epsilon) - f(z - epsilon)) / (2 * epsilon)
  for (let z = end; z < 261; z += .5) {
    assert.ok(Math.abs(derivative(bend, z) - drift(z)) < .00001)
    assert.ok(Math.abs(derivative(grade, z) + Math.tan(2 * Math.asin(tilt(z).x))) < .00001)
  }
  assert.equal(bend(end), 0)
  assert.ok(Math.abs(grade(214) - 10.61) < .05)
  assert.ok(Math.abs(grade(242) - 10.43) < .06)
  assert.ok(grade(211) - 2.51 - landY(61, 211) > 4.3)
})

test('the entire river walk is under the lens and within flight limits', () => {
  const p = camera.position.clone()
  const previous = p.clone().set(start, walkY(start) + eyeHeight, walkZ(start))
  let distance = 0
  const steps = Math.ceil((junction - start) / 0.05)
  for (let i = 0; i <= steps; ++i) {
    const x = start + (junction - start) * i / steps
    const z = walkZ(x)
    const y = walkY(x)
    p.set(x, y + eyeHeight, z)
    constrain(p, previous)
    assert.equal(p.x, x)
    assert.equal(p.z, z)
    assert.equal(p.y, y + eyeHeight)
    assert.equal(landY(x, z), y)
    assert.ok(z > edgeZ(x) + 1.2)
    assert.ok(z < inlandZ(x) - 1.3)
    assert.ok(trailWest(x) >= inlandZ(x))
    assert.ok(trailEast(x) <= roadZ(x) - roadHalf(x) - 1.5)
    assert.ok(nearPlane(p) < 0.1)
    assert.ok(Math.abs(previous.y - p.y) < 0.002)
    distance += previous.distanceTo(p)
    previous.copy(p)
  }
  assert.ok(distance > 471 && distance < 472)
})

test('the walking line clears both sides of the four narrows by the seat', () => {
  for (const [x, width] of [[96.3, 2.72], [113.9, 2.69], [130.8, 2.66], [148.5, 2.72]]) {
    assert.ok(Math.abs(inlandZ(x) - edgeZ(x) - width) < .025)
    const middle = (inlandZ(x) + edgeZ(x)) / 2
    assert.ok(Math.abs(walkZ(x) - middle) < .04)
  }
  for (const x of [105.45, 122.65, 139.62]) assert.ok(inlandZ(x) - edgeZ(x) > 3.82)
})

test('the verge, asphalt and promenade share a level wherever they meet', () => {
  for (let x = 330; x < junction; x += 0.046) {
    for (const z of [inlandZ(x), trailWest(x), trailEast(x)]) {
      const gap = landY(x, z - 1e-5) - landY(x, z + 1e-5)
      assert.ok(Math.abs(gap) < 0.0001, 'step at ' + x + ', ' + z)
    }
  }
})

test('the four Third Avenue columns fit inside the raised median', () => {
  for (const span of [-9, -3, 3, 9]) {
    for (const a of [-.92, .92]) for (const b of [-.92, .92]) {
      const x = 426.1 + (span + a - .085 * b) / Math.hypot(1, .085)
      const z = 114.43 - (.085 * (span + a) + b) / Math.hypot(1, .085)
      assert.ok(Math.abs(z - roadZ(x)) + .14 < median(x))
      assert.ok(roadHalf(x) - median(x) >= 3.75)
    }
  }
})

test('below the wall the grass shelf runs down from the pavement to the upper pool', () => {
  for (let x = quayEnd; x < last; x += .25) {
    const lip = edgeZ(x) - .308, rim = basinZ(x)
    assert.ok(lip > rim + 3)
    assert.equal(shelfY(x, lip), walkY(x))
    assert.ok(Math.abs(shelfY(x, rim)) < 1e-6)
    assert.ok(shelfY(x, rim - .5) < 0)
    assert.ok(shelfY(x, rim + .5) > 0)
    assert.ok(trailEast(x) + 1 < roadZ(x) - roadHalf(x))
  }
})

test('cutting the paths partitions each cell and retains its grade', () => {
  const { park, street } = paths()
  let area, paved, turf
  const point = (x, z) => [x, 0.07 * x - 0.03 * z, z, 0, 0, 1, 1]
  const check = polygon => {
    const [a, , b] = polygon[0]
    for (const vertex of polygon) {
      assert.ok(vertex.every(Number.isFinite))
      const [x, y, z] = vertex
      assert.ok(Math.abs(point(x, z)[1] - y) < 1e-9)
    }
    for (let i = 2; i < polygon.length; ++i) {
      const [x, , z] = polygon[i - 1], [u, , v] = polygon[i]
      const twice = (u - a) * (z - b) - (x - a) * (v - b)
      assert.ok(twice > -1e-10)
      area += 0.5 * twice
    }
  }
  const cut = cutPaths([...park, ...street], { patch(p) { turf++; check(p) } },
    { patch(p) { paved++; check(p) } })
  for (const [cx, cz] of [[10, 173], [19, 178], [83, 159], [105, 166], [116, 163], [158, 143], [222, 130], [286, 127]]) {
    turf = paved = 0
    for (let x = cx - 3; x < cx + 3; x += 0.5) {
      for (let z = cz - 3; z < cz + 3; z += 0.75) {
        area = 0
        if (cut(point(x, z), point(x, z + 0.75), point(x + 0.5, z + 0.75), point(x + 0.5, z))) {
          assert.ok(Math.abs(area - 0.375) < 1e-8)
        }
      }
    }
    assert.ok(paved && turf, 'crossing at ' + cx)
  }
})
