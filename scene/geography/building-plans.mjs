import { readFileSync } from 'node:fs'

const palette = [
  [0xb17d60, 0xa88770, 0xb59a80, 0x945c42, 0xb2a59a, 0xb79776, 0x907463, 0xa99d92],
  [0x9f8875, 0xb4b2aa, 0x966349, 0xb1ab98, 0x898482, 0x907363, 0xc4b7a9, 0xafa599],
  [0xb99779, 0xd1c2a3, 0xa39c8a, 0xa76d56, 0x967568, 0x8f8981, 0xbdb6ac, 0xaa856b],
  [0x687a86, 0x7192a5, 0x688898, 0x94a7b2, 0x999c97, 0x60768f, 0x878589, 0x709195],
  [0x94928b, 0xb2ada6, 0x968675, 0xa39684],
]

export function plans(data, visit) {
  let offset = data.indexOf(10)
  const names = new TextDecoder().decode(data.subarray(0, offset++)).split(' ')
  function number() {
    let n = 0,
      step = 0,
      b
    do {
      b = data[offset++]
      n |= (b & 127) << step
      step += 7
    } while (b & 128)
    return (n >>> 1) ^ -(n & 1)
  }
  while (offset < data.length) {
    const key = names[data[offset++]]
    const flags = data[offset++],
      seed = data[offset++],
      floors = data[offset++]
    const kind = flags & 7
    const base = number() / 4,
      top = number() / 4
    const count = number(),
      path = []
    const scale = key ? 4 : 2
    let x = 0,
      z = 0
    for (let i = 0; i < count; i++) {
      x += number()
      z += number()
      path.push([x / scale, z / scale])
    }
    const paint = palette[kind]
    visit(key, path, base, top, floors, paint[seed % paint.length], kind, Boolean(flags & 8))
  }
}

const special = {
  carlyleBase: [0xb69374, 1],
  churchill: [0x905749, 2],
  gateway: [0x7290a7, 3],
  fedGlass: [0x47515a, 3],
  fedWall: [0xb9a480, 1],
  towerB: [0xb3a58e, 2],
  south: [0x8db9c2, 3],
  southEast: [0x81a5c1, 3],
  southWest: [0x81a5c1, 3],
  fifthEast: [0x8bb8c5, 3],
  fifthWest: [0x83a4a7, 3],
  annex: [0xbd9a71, 1],
}


export const landmarks = new Map()
export const outlines = []
const data = readFileSync(new URL('../assets/flight/city.bin', import.meta.url))
plans(data, (key, path, base, top, floors, color, kind, raised) => {
  if (special[key]) [color, kind] = special[key]
  const part = [path, base, top, floors, color, kind, raised]
  if (key) landmarks.set(key, part)
  if (!['post', 'fed', 'fedWall', 'fedGlass', 'crown', 'ids', 'wells', 'capella', 'sixth',
        'carlyle', 'carlyleBase', 'washington'].includes(key)) outlines.push(part)
})
