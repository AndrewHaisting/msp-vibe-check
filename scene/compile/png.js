import { deflateSync, crc32 } from 'node:zlib'

const kinds = { 1: 0, 2: 4, 3: 2, 4: 6 }

function chunk(name, body) {
  const out = Buffer.alloc(body.length + 12)
  out.writeUInt32BE(body.length)
  out.write(name, 4, 'latin1')
  Buffer.from(body).copy(out, 8)
  out.writeUInt32BE(crc32(out.subarray(4, body.length + 8)), body.length + 8)
  return out
}

export function png({ width, height, channels, data }) {
  const row = width * channels, raw = Buffer.alloc((row + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (row + 1)] = 2
    for (let x = 0; x < row; x++) raw[y * (row + 1) + 1 + x] = data[y * row + x] - (y ? data[(y - 1) * row + x] : 0)
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width)
  head.writeUInt32BE(height, 4)
  head.set([8, kinds[channels], 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}
