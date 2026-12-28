import { surveyFields, scales, field } from './survey-rows.js'

export function packRows(tiles) {
  const bytes = [], decimals = [], strings = []
  const labels = new Map(), numbers = new Map()
  const literal = Buffer.alloc(8)
  function integer(n) {
    while (n >= 128) {
      bytes.push((n & 127) | 128)
      n >>>= 7
    }
    bytes.push(n)
  }
  function signed(n) {
    integer(n < 0 ? -2 * n - 1 : 2 * n)
  }
  function label(text) {
    if (!labels.has(text)) labels.set(text, strings.push(text) - 1)
    integer(labels.get(text))
  }
  function write(value) {
    if (value === null) bytes.push(field.nil)
    else if (typeof value === 'boolean') bytes.push(value ? field.yes : field.no)
    else if (Array.isArray(value)) {
      if (value.length < field.smallInteger - field.shortArray) bytes.push(field.shortArray + value.length)
      else {
        bytes.push(field.array)
        integer(value.length)
      }
      for (const item of value) write(item)
    } else if (typeof value === 'object') {
      bytes.push(field.object)
      const keys = Object.keys(value)
      integer(keys.length)
      for (const key of keys) {
        label(key)
        write(value[key])
      }
    } else if (typeof value === 'string') {
      bytes.push(field.text)
      label(value)
    } else if (!Number.isFinite(value)) throw Error('Invalid survey number')
    else if (Number.isInteger(value) && Math.abs(value) < 2 ** 30) {
      if (value + field.zero >= field.smallInteger && value + field.zero < 256) bytes.push(field.zero + value)
      else {
        bytes.push(field.integer)
        signed(value)
      }
    } else if (numbers.has(value)) {
      bytes.push(field.reference)
      integer(numbers.get(value))
    } else {
      numbers.set(value, numbers.size)
      for (const [index, scale] of scales.entries()) {
        const n = Math.round(value * scale)
        if (Math.abs(n) < 2 ** 30 && n / scale === value) {
          bytes.push(field.scaled + index)
          signed(n)
          return
        }
      }
      bytes.push(field.double)
      literal.writeDoubleLE(value)
      decimals.push(...literal)
    }
  }
  let gap = 0
  const rows = tiles.map(tile => {
    const row = { ...tile }
    let mask = 0
    for (let i = 0; i < surveyFields.length; i++)
      if (row[surveyFields[i]] !== undefined) mask |= 1 << i
    if (!mask) gap++
    else {
      integer(gap)
      integer(mask)
      gap = 0
      for (const name of surveyFields) if (row[name] !== undefined) {
        write(row[name])
        delete row[name]
      }
    }
    return row
  })
  const planes = Buffer.alloc(decimals.length)
  const count = decimals.length / 8
  for (let i = 0; i < count; i++)
    for (let j = 0; j < 8; j++) planes[j * count + i] = decimals[i * 8 + j]
  return [rows, strings, Buffer.from(bytes).toString('base64'), planes.toString('base64')]
}
