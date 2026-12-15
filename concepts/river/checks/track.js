// Browser-side diagnostic. Each sample projects the same camera rays into
// the new frame. A cubic B-spline keeps the filter width nearly independent
// of the subpixel phase. It softens 1px outliers, so check the raw strips too.
export function measure({ transforms, motion, split, flash, pin, tile = 32 }) {
  const canvas = document.querySelector('canvas'),
    gl = canvas.getContext('webgl2')
  const { width: w, height: h } = canvas,
    pixels = w * h
  const frames = transforms.length
  const round = (n) => Number(n.toFixed(4))
  const input = Array.from({ length: 3 }, () => new Uint8Array(pixels * 4))
  const track = Array.from({ length: 3 }, () => new Float32Array(pixels))
  const light = new Float32Array(pixels),
    peak = new Float32Array(pixels)
  const cols = Math.ceil(w / tile)
  const scores = new Float64Array(cols * Math.ceil(h / tile))
  const margin = Math.ceil(Math.max(...transforms.map((t) => Math.hypot(t.x, t.y))) * 1.8) + 6
  if (pin && (pin[0] < margin || pin[0] >= w - margin || pin[1] < margin || pin[1] >= h - margin))
    throw Error('PATCH outside common image area')
  const all = { sum: 0, n: 0, strong: 0, max: 0 },
    lower = { ...all },
    upper = { ...all }
  const perFrame = [],
    patchScores = []
  let pinned
  let worst = { rms: 0 },
    peakFrame = 0
  const offset = (x, y) => 4 * ((h - 1 - y) * w + x)
  function spline(x) {
    return [(1 - x) ** 3, 4 + x * x * (3 * x - 6), 1 + 3 * x + 3 * x * x - 3 * x * x * x, x * x * x].map(
      (v) => v / 6,
    )
  }
  const taps = Array.from({ length: 1024 }, (_, i) => spline((i + 0.5) / 1024))
  function reproject(a, m, out) {
    for (let i = 0, j = 0; i < pixels; i++, j += 4)
      light[i] = 0.2126 * a[j] + 0.7152 * a[j + 1] + 0.0722 * a[j + 2]
    for (let y = margin; y < h - margin; y++) {
      const dx = m[3] * y + m[6],
        dy = m[4] * y + m[7],
        dz = m[5] * y + m[8]
      for (let x = margin; x < w - margin; x++) {
        const z = 1 / (m[2] * x + dz)
        const u = (m[0] * x + dx) * z,
          v = (m[1] * x + dy) * z
        const ix = Math.floor(u),
          iy = Math.floor(v)
        if (ix < 1 || iy < 1 || ix >= w - 2 || iy >= h - 2) throw Error('Pan too far for comparison')
        const X = taps[Math.floor((u - ix) * 1024)],
          Y = taps[Math.floor((v - iy) * 1024)]
        let value = 0,
          i = (h - iy) * w + ix - 1
        for (let k = 0; k < 4; k++, i -= w) {
          value +=
            Y[k] * (X[0] * light[i] + X[1] * light[i + 1] + X[2] * light[i + 2] + X[3] * light[i + 3])
        }
        out[y * w + x] = value
      }
    }
  }
  function png(width, height, paint) {
    const img = document.createElement('canvas')
    img.width = width
    img.height = height
    const ctx = img.getContext('2d'),
      d = ctx.createImageData(width, height)
    paint(d.data)
    ctx.putImageData(d, 0, 0)
    return img.toDataURL().split(',')[1]
  }
  function strip(f, x, y) {
    const width = 192,
      height = 116
    // Centre each unfiltered crop on the same ray, to within half a pixel.
    return png(3 * width, height, (data) => {
      for (let k = 0; k < 3; k++) {
        const m = transforms[f + k - 1].m,
          src = input[(f + k - 1) % 3]
        const z = m[2] * x + m[5] * y + m[8]
        const left = Math.round((m[0] * x + m[3] * y + m[6]) / z) - width / 2
        const top = Math.round((m[1] * x + m[4] * y + m[7]) / z) - height / 2
        for (let j = 0; j < height; j++)
          for (let i = 0; i < width; i++) {
            if (i + left < 0 || i + left >= w || j + top < 0 || j + top >= h) continue
            const p = offset(i + left, j + top),
              q = 4 * (i + (j * 3 + k) * width)
            for (let l = 0; l < 4; l++) data[q + l] = src[p + l]
          }
      }
    })
  }
  function frame(i) {
    const step = transforms[i]
    canvas.dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: window.testPointer,
        pointerType: 'mouse',
        clientX: w / 2 + step.x,
        clientY: h / 2 + step.y,
        buttons: 1,
      }),
    )
    window.advance()
    const a = input[i % 3]
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a)
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost() || !a[3]) throw Error('No frame read back')
    if (flash && i === Math.floor(frames / 2)) {
      for (let y = 128; y < 160; y++)
        for (let x = 256; x < 288; x++) {
          const p = offset(x, y),
            v = a[p + 1] < 128 ? 255 : 0
          a[p] = a[p + 1] = a[p + 2] = v
        }
    }
    reproject(a, step.m, track[i % 3])
  }
  for (let i = 0; i < frames; i++) {
    frame(i)
    if (i < 2) continue
    const a = track[(i - 2) % 3],
      b = track[(i - 1) % 3],
      c = track[i % 3]
    scores.fill(0)
    let strong = 0,
      max = 0
    for (let y = margin; y < h - margin; y++) {
      let sum = 0,
        n = 0,
        high = 0
      const row = Math.floor(y / tile) * cols
      for (let x = margin; x < w - margin; x++) {
        const p = y * w + x
        // Only count excursions above BOTH neighbours or below BOTH.
        // A constant or monotone signal scores zero.
        const left = b[p] - a[p],
          right = b[p] - c[p]
        const e = left * right <= 0 ? 0 : Math.min(Math.abs(left), Math.abs(right))
        peak[p] = Math.max(peak[p], e)
        sum += e * e
        n++
        if (e > 16) high++
        max = Math.max(max, e)
        scores[row + Math.floor(x / tile)] += e * e
      }
      const region = y < split * h ? upper : lower
      region.sum += sum
      region.n += n
      region.strong += high
      strong += high
      all.sum += sum
      all.n += n
      all.strong += high
    }
    perFrame.push(strong)
    if (max > all.max) {
      all.max = max
      peakFrame = i - 1
    }
    for (let k = 0; k < scores.length; k++) {
      const rms = Math.sqrt(scores[k]) / tile
      if (rms > worst.rms)
        worst = {
          rms,
          x: ((k % cols) + 0.5) * tile,
          y: (Math.floor(k / cols) + 0.5) * tile,
          frame: i - 1,
        }
    }
    if (pin) {
      const [x, y, f] = pin
      patchScores.push(Math.sqrt(scores[Math.floor(y / tile) * cols + Math.floor(x / tile)]) / tile)
      if (f === i - 1) pinned = strip(f, x, y)
    }
    if (worst.frame === i - 1) worst.png = strip(i - 1, worst.x, worst.y)
  }
  const heat = png(w, h, (out) => {
    for (let i = 0; i < pixels; i++) {
      const e = Math.max(0, peak[i] - 0.75)
      out[4 * i] = Math.min(255, Math.round(e * 14))
      out[4 * i + 1] = Math.min(255, Math.round(e * 5))
      out[4 * i + 2] = Math.min(255, Math.round(e * 2))
      out[4 * i + 3] = 255
    }
  })
  const summarize = ({ sum, n, strong }) => ({
    rms: round(Math.sqrt(sum / n)),
    over16Percent: round((100 * strong) / n),
  })
  const { png: detail, ...patch } = worst
  return {
    motion,
    frames,
    margin,
    split,
    upper: summarize(upper),
    lower: summarize(lower),
    ...summarize(all),
    peak: round(all.max),
    peakFrame,
    patch: { ...patch, rms: round(patch.rms) },
    perFrame,
    pinned,
    pin: pin && {
      at: pin,
      peakRms: round(Math.max(...patchScores)),
      frameRms: round(patchScores[pin[2] - 1]),
    },
    heat,
    detail,
  }
}
