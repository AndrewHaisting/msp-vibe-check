import { streetHeight } from '../../tyler/ground.js'
export { random } from '../../library/plants.js'

export function tree(make, x, z, height, spread, seed, { base = streetHeight(x, z) - .1, stems = 1, bark } = {}) {
  const model = bark ? 'birch' : stems > 1 ? 'clump' : 'broadleaf'
  make.place(model, [x, base, z], height, seed, spread / .8)
}

export function shrub(make, x, y, z, radius, seed, palette) {
  make.place(palette ? 'flowerBed' : 'shrub', [x, y, z], radius, seed)
}

export function grass(make, x, y, z, height, seed, tint) {
  make.place(tint === 0x9a8f52 ? 'straw' : 'grass', [x, y, z], height, seed)
}
