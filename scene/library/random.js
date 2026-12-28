export function seedRandom(seed) {
  const state = new Uint32Array([seed])
  return () => {
    state[0] = Math.imul(state[0], 1664525) + 1013904223
    return state[0] / 4294967296
  }
}
