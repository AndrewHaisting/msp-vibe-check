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
