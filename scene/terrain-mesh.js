// See tools/flight/terrain.py. Vertices use quarter metres horizontally
// and tenths vertically. Indices after the first are local to the triangle.
export function decodeTerrain(bytes) {
  let offset = 0
  function read() {
    let n = 0, shift = 0, octet
    do {
      octet = bytes[offset++]
      n |= (octet & 127) << shift
      shift += 7
    } while (octet & 128)
    return (n >>> 1) ^ -(n & 1)
  }
  const count = read()
  const positions = new Float32Array(count * 3)
  for (let k = 0; k < 3; k++) {
    let n = 0
    for (let i = 0; i < count; i++) {
      n += read()
      positions[i * 3 + k] = n / (k === 1 ? 10 : 4)
    }
  }
  function faces() {
    const indices = new Uint16Array(read() * 3)
    let first = 0
    for (let i = 0; i < indices.length; i += 3) {
      first += read()
      indices[i] = first
      indices[i + 1] = first + read()
      indices[i + 2] = first + read()
    }
    return indices
  }
  const land = faces(), pool = faces(), falls = faces()
  if (offset !== bytes.length) throw Error('Incomplete terrain')
  return { positions, land, pool, falls }
}
