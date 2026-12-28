export async function difference(images) {
  const pixels = await Promise.all(images.map(async url => {
    const img = new Image()
    img.src = url
    await img.decode()
    const ctx = new OffscreenCanvas(img.width, img.height).getContext('2d')
    ctx.drawImage(img, 0, 0)
    return ctx.getImageData(0, 0, img.width, img.height).data
  }))
  const [a, b] = pixels
  if (a.length !== b.length) throw Error('View size mismatch')
  let changed = 0, sum = 0
  for (let i = 0; i < a.length; i += 4) {
    const delta = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]))
    if (delta > 20) changed++
    sum += delta
  }
  return { fraction: changed * 4 / a.length, mean: sum * 4 / a.length }
}

export async function differences({ image, old, width, height, count }) {
  const load = async source => {
    const img = new Image()
    img.src = source
    await img.decode()
    const pen = new OffscreenCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true })
    pen.drawImage(img, 0, 0)
    return pen
  }
  const a = await load(image), b = await load(old)
  const frames = []
  for (let i = 0; i < count; i++) {
    const area = [i % 4 * width, Math.floor(i / 4) * height, width, height]
    const left = a.getImageData(...area).data, right = b.getImageData(...area).data
    let changed = 0, total = 0
    for (let j = 0; j < left.length; j += 4) {
      const d = Math.max(Math.abs(left[j] - right[j]), Math.abs(left[j + 1] - right[j + 1]), Math.abs(left[j + 2] - right[j + 2]))
      if (d > 20) changed++
      total += d
    }
    frames.push({ fraction: changed / (width * height), mean: total / (width * height) })
  }
  return frames
}
