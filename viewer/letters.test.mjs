import test from 'node:test'
import assert from 'node:assert/strict'
import { RedFormat } from 'three'
import { lettering } from '../scene/library/letters.js'

test('the text atlas keys exact styles, splits long lists, and retains the source of repeated words', () => {
  const previous = globalThis.OffscreenCanvas
  const written = []
  globalThis.OffscreenCanvas = class {
    getContext() {
      return {
        measureText: () => ({ actualBoundingBoxLeft: 0, actualBoundingBoxRight: 900, actualBoundingBoxAscent: 80, actualBoundingBoxDescent: 9 }),
        setTransform() {},
        resetTransform() {},
        fillText(text) { written.push([text, this.font]) },
        getImageData(x, y, w, h) { return { data: new Uint8Array(w * h * 4) } },
      }
    }
  }
  try {
    const row = (text, weight, source) => ({
      source, args: [text, [2, 4, 6], [1, 0, 0], [0, 1, 0], 1.2, .15, 0xefefef, { weight }],
    })
    const pages = []
    const series = Array.from({ length: 21 }, (_, i) => row('Building ' + i, 500, 'front'))
    series.push(row('Building 0', 700, 'garage'), row('Building 0', 500, 'rear'))
    const tasks = [...lettering(series, entry => pages.push(entry))]
    assert.ok(pages.length > 1)
    assert.equal(pages[0].map.image.height, 512)
    assert.equal(pages.at(-1).map.image.height, 256)
    assert.equal(written.length, 22)
    assert.ok(written.at(-1)[1].includes('700'))
    assert.equal(tasks.length, pages.length + written.length)
    assert.equal(pages[0].sources.at(-1), 'rear')
    assert.equal(pages.at(-1).sources.at(-1), 'garage')
    for (const { shape, map, sources, ends } of pages) {
      assert.equal(map.format, RedFormat)
      assert.equal(ends.length, sources.length)
      assert.equal(ends.at(-1), shape.index.count / 3)
      assert.ok(shape.attributes.uv.array.every(v => v >= 0 && v <= 1))
      map.dispose()
      shape.dispose()
    }
  } finally {
    if (previous) globalThis.OffscreenCanvas = previous
    else delete globalThis.OffscreenCanvas
  }
})
