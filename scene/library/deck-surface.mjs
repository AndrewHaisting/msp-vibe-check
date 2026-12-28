const band = {
  surface: 'wearing', drape: true, cast: false, reflect: false, range: 1490,
  attributes: { position: 3, axis: 4, profile: 4, directions: 4 },
  shader: 'scene/library/deck.glsl', texture: 'scene/current.js · waveMap and aggregate',
}
const order = [0, 1, 2, 2, 1, 3]
const fixed = [0, 0]

export function deckSurface({ make, local }) {
  function row(at, start, end, station, kind, phase, across, along, glow) {
    const basisU = Array.isArray(across) ? across : fixed
    const basisV = Array.isArray(along) ? along : fixed
    const u = basisU === fixed ? across : 0, v = basisV === fixed ? along : 0
    return [start, end].flatMap(d => [
      ...local(at(d)), d, station, end - start, kind, phase, u, v, glow, ...basisU, ...basisV,
    ])
  }
  function connect(a, b) {
    make.geometry(band, new Float32Array([...a, ...b]), order)
  }
  return { row, connect }
}
