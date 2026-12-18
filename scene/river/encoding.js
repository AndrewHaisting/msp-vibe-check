// Signed base-32 varints. The high bit of each six-bit symbol means continue.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export function unpack(text, delta = true) {
  const values = []
  let word = 0,
    shift = 0,
    last = 0
  for (let i = 0; i < text.length; i++) {
    const digit = alphabet.indexOf(text[i])
    word |= (digit & 31) << shift
    shift += 5
    if (digit < 32) {
      last = (delta ? last : 0) + ((word >>> 1) ^ -(word & 1))
      values.push(last)
      word = shift = 0
    }
  }
  return values
}
