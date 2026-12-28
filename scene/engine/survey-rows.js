export const surveyFields = ['land', 'decks', 'light', 'bounds', 'clip', 'margins', 'rowLights']
export const scales = [1000, 100, 10000, 1000000]

export const field = {
  nil: 0, yes: 1, no: 2, array: 3, object: 4, text: 5, integer: 6, reference: 7,
  scaled: 8, double: 12, shortArray: 16, smallInteger: 76, zero: 86,
}

export function expandRows(rows, strings, data, decimals) {
  const raw = atob(data), planes = atob(decimals)
  const count = planes.length / 8
  if (!Number.isInteger(count)) throw Error('Truncated survey coordinate')
  const literal = new DataView(new ArrayBuffer(8))
  const numbers = []
  let offset = 0, next = 0
  function byte() {
    if (offset >= raw.length) throw Error('Truncated survey')
    return raw.charCodeAt(offset++)
  }
  function integer() {
    let n = 0
    for (let step = 0; step < 35; step += 7) {
      const b = byte()
      if (step === 28 && b > 15) throw Error('Invalid survey index')
      n |= (b & 127) << step
      if (b < 128) return n >>> 0
    }
    throw Error('Invalid survey index')
  }
  function signed() {
    const n = integer()
    return (n >>> 1) ^ -(n & 1)
  }
  function reference(table) {
    const i = integer()
    if (i >= table.length) throw Error('Unknown survey reference')
    return table[i]
  }
  function value() {
    const tag = byte()
    if (tag >= field.smallInteger) return tag - field.zero
    if (tag >= field.shortArray || tag === field.array) {
      const n = tag === field.array ? integer() : tag - field.shortArray
      const result = []
      for (let i = 0; i < n; i++) result.push(value())
      return result
    }
    if (tag < field.array) return tag === field.nil ? null : tag === field.yes
    if (tag === field.object) {
      const n = integer(), pairs = []
      for (let i = 0; i < n; i++) pairs.push([reference(strings), value()])
      return Object.fromEntries(pairs)
    }
    if (tag === field.text) return reference(strings)
    if (tag === field.integer) return signed()
    if (tag === field.reference) return reference(numbers)
    if (tag > field.double) throw Error('Unknown survey field')
    let number
    if (tag < field.double) number = signed() / scales[tag - field.scaled]
    else {
      if (next >= count) throw Error('Missing survey coordinate')
      for (let i = 0; i < 8; i++) literal.setUint8(i, planes.charCodeAt(i * count + next))
      next++
      number = literal.getFloat64(0, true)
    }
    if (!Number.isFinite(number)) throw Error('Invalid survey coordinate')
    numbers.push(number)
    return number
  }
  let index = -1
  while (offset < raw.length) {
    index += integer() + 1
    const mask = integer()
    if (!rows[index] || !mask || mask >= 1 << surveyFields.length) throw Error('Invalid survey row')
    for (let j = 0; j < surveyFields.length; j++) if (mask & (1 << j)) rows[index][surveyFields[j]] = value()
  }
  if (next !== count) throw Error('Trailing survey coordinates')
  return rows
}
