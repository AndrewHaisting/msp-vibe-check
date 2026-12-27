import { streetHeight } from './tyler-kit.js'
import { random } from '../../library/plants.js'

export { random }

const share = (seed, step) => (Math.abs(Math.sin(seed * 12.9898 + step * 78.233)) * 43758.5453) % 1

export function tree(make, x, z, height, spread, seed, { base = streetHeight(x, z) - .1, stems = 1, kind = stems > 1 ? 'serviceberry' : 'tree' } = {}) {
  make.grow(kind, x, base, z, height, { spread: spread * 1.1, yaw: share(seed, 1) * 6.283, tone: share(seed, 2) })
}

export function shrub(make, x, y, z, radius, seed, palette, count, kind = 'shrub') {
  make.grow(kind, x, y, z, radius * 1.4, { spread: 1.8, yaw: share(seed, 1) * 6.283, tone: share(seed, 2) })
}

export function grass(make, x, y, z, height, seed, tint, blades, kind = 'grass') {
  make.grow(kind, x, y, z, height, { yaw: share(seed, 1) * 6.283, tone: tint > 0x8c0000 ? .8 : .35 })
}
