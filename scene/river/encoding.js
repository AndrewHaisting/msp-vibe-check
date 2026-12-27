const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const symbols = new Uint8Array(128)
for (let i = 0; i < alphabet.length; i++) symbols[alphabet.charCodeAt(i)] = i
export function pack(values) {
  let text = ''
  for (const value of values) {
    let word = ((value << 1) ^ (value >> 31)) >>> 0
    while (word >= 32) {
      text += alphabet[32 + (word & 31)]
      word >>>= 5
    }
    text += alphabet[word]
  }
  return text
}

export function unpack(text, delta = true) {
  const values = new Int32Array(text.length)
  let count = 0,
    word = 0,
    shift = 0,
    last = 0
  for (let i = 0; i < text.length; i++) {
    const digit = symbols[text.charCodeAt(i)]
    word |= (digit & 31) << shift
    shift += 5
    if (digit < 32) {
      last = (delta ? last : 0) + ((word >>> 1) ^ -(word & 1))
      values[count++] = last
      word = shift = 0
    }
  }
  return values.subarray(0, count)
}
