const format = new Intl.NumberFormat('en-US')

export function elevation(metres) {
  if (metres < 10) return metres.toFixed(2) + ' m'
  if (metres < 999.5) return Math.round(metres) + ' m'
  const km = metres / 1000
  if (km < 100) return format.format(Math.round(km * 10) / 10) + ' km'
  if (km >= 1e6) return format.format(Math.round(km / 10000) / 100) + 'M km'
  return format.format(Math.round(km)) + ' km'
}
