import { end, underDeckLights } from '../../geography/hennepin.js'

export function underDeck(bulbs, m) {
  const { details, plate, flare } = bulbs
  for (const { x, y, z, wing } of underDeckLights) {
    if (z < end) {
      details.box(m.girder, x, y + .248, z - .259, .141, .11, .68)
    } else {
      details.box(m.girder, x + wing * .242, y + .233, z, .91, .076, .141)
    }
    details.box(m.dark, x, y + .13, z, .525, .183, .392)
    details.box(m.girder, x, y + .054, z, .548, .043, .423, 0x788280)
    details.box(plate, x, y + .009, z, .448, .068, .333, 0xe8fff4)
    flare(x, y - .061, z, 2.45, 0xceefff, .84)
  }
}
