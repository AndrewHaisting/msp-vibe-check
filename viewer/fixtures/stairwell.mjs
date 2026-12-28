import { definePlace } from '../../scene/places/define.mjs'
import { BRICK, CONCRETE, GLOW } from '../../scene/library/mason.js'

function building({ make, light }) {
  function slab(left, top, right, bottom, y) {
    make.box(CONCRETE, left, right, y - .16, y, top, bottom, 0xb89f7d)
    make.floor([left, top, right, bottom], y, { opening: y < 10 })
  }
  slab(-8, -6, 8, 3, 10)
  slab(-8, 3, -3.2, 5, 10)
  slab(-8, 5, 8, 6, 10)
  slab(3.2, -3, 8, 3, 13.2)
  slab(3.2, 3, 8, 5, 6.8)
  for (let i = 0; i < 16; i++) {
    const x = -3.2 + i * .4
    slab(x, -1, x + .4, 1, 10 + (i + 1) * .2)
    slab(x, 3, x + .4, 5, 10 - (i + 1) * .2)
  }
  for (const z of [-3, 2.84]) make.box(BRICK, -6, 8, 10, 16.4, z, z + .16, 0x954934)
  make.box(BRICK, 7.84, 8, 10, 16.4, -3, 3, 0x954934)
  make.box(CONCRETE, -6, 8, 16.3, 16.4, -3, 3, 0x716451)
  make.box(GLOW, -.58, -.08, 15.92, 16.1, -.22, .22, 0xffd67a, 2, 0, 120)
  light.room([-6, 10, -3, 8, 16.3, 3])
  light.lamp([-.33, 15.9, 0], 0xffd67a, 112, 12)
}

export const stairs = definePlace({
  id: 'stairwell', origin: [-512, -2048], heading: .32, floor: 10,
  extent: [-8, -6, 16, 12], coverage: [-8, -6, 8, 6], ground: () => 10,
}, { skin: building })
