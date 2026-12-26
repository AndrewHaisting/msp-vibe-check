const deck = 36, city = 720, space = 10_000_000
const departure = deck / 12
const skyline = departure + 6 * Math.log((city + deck) / (2 * deck))
const offset = city - 2 * (city + deck) / 6
const orbit = skyline + 2 * Math.log((space - offset) / (city - offset))
const cruise = (space - offset) / 2

export const climb = {
  clearAbove: deck,
  seconds(y) {
    if (y <= deck) return y / 12
    if (y <= city) return departure + 6 * Math.log((y + deck) / (2 * deck))
    if (y <= space) return skyline + 2 * Math.log((y - offset) / (city - offset))
    return orbit + (y - space) / cruise
  },
  height(t) {
    if (t <= departure) return t * 12
    if (t <= skyline) return 2 * deck * Math.exp((t - departure) / 6) - deck
    if (t <= orbit) return offset + (city - offset) * Math.exp((t - skyline) / 2)
    return space + (t - orbit) * cruise
  },
}

const landscapeFov = 29.2

export function fieldOfView(aspect) {
  const slope = Math.tan(landscapeFov * Math.PI / 360) * Math.max(1, 1.08 / aspect)
  const field = Math.atan(slope) * 360 / Math.PI
  if (field <= 88) return field
  const excess = Math.min(16, field - 88)
  return 88 + excess - excess * excess / 32
}
