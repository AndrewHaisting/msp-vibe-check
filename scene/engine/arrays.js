export function arrange(bytes, data, start, end, stride, read) {
  const words = new Int32Array(data.buffer, data.byteOffset, data.length)
  const n = (end - start) / stride
  for (let column = 0; column < stride; column++) {
    let previous = 0, k = start * 4 + column * n * 4
    for (let i = start + column; i < end; i += stride, k++) {
      if (read) {
        const step = bytes[k] | bytes[k + n] << 8 | bytes[k + 2 * n] << 16 | bytes[k + 3 * n] << 24
        previous = words[i] = (previous + step) | 0
      } else {
        const step = words[i] - previous
        previous = words[i]
        bytes[k] = step
        bytes[k + n] = step >>> 8
        bytes[k + 2 * n] = step >>> 16
        bytes[k + 3 * n] = step >>> 24
      }
    }
  }
}
