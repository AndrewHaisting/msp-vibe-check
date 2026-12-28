export function guthrieBlock(s, v) {
  return s > 239 && s < 337 && v > 3 && v < 152
}

export function westMills(s, v) {
  return (
    (s > -19 && s < 37 && v > 6 && v < 85) || (s > 84 && s < 215 && v > 6 && v < 94 && (s < 150 || v < 55))
  )
}
