import { focusUniforms } from './focus.js'
import { roomMaps } from './probe.js'
import { lampGrid } from './lamp-grid.js'
import * as T from 'three'

export function skyRegion([x, z, w, h], [left, top, right, bottom]) {
  const u = Math.max(x, Math.floor(left)), v = Math.max(z, Math.floor(top))
  return [u, v, Math.max(0, Math.min(x + w, Math.ceil(right)) - u), Math.max(0, Math.min(z + h, Math.ceil(bottom)) - v)]
}

export function receiver({ renderer, toSun, night, turn, extent, shadowArea, floor, grain, fixtures, atlas, depth }) {
  const sky = shadowArea && skyRegion(extent, shadowArea)
  const sun = toSun.clone().applyMatrix4(turn.clone().invert())
  const { rooms, probes, shade, release } = roomMaps(atlas)
  const { book: lampBook, cells: lampCells, levels, contacts, advance: sortLamps } = lampGrid(extent, fixtures, rooms)
  const uniforms = {
    ...focusUniforms(null),
    night,
    localFloor: { value: floor },
    noiseBook: { value: grain },
    blockDepth: { value: null },
    blockSun: { value: new T.Matrix4() },
    blockSpan: { value: new T.Vector2() },
    localSun: { value: sun },
    skySun: { value: toSun },
    blockSky: { value: null },
    skyMix: { value: 0 },
    skyArea: { value: sky ? new T.Vector4(...sky) : new T.Vector4(0, 0, 0, 0) },
    skyExtent: { value: new T.Vector4(...extent) },
    blockTurn: { value: new T.Matrix3().setFromMatrix4(turn) },
    lampBook: { value: lampBook },
    probes: { value: probes },
    floorShade: { value: shade },
    firstRoom: { value: fixtures.length },
    roomCount: { value: rooms.length },
    lampCells: { value: lampCells },
    lampLevels: { value: levels },
    contactMap: { value: contacts.map },
    contactCorner: { value: contacts.corner },
  }

  function offscreen(work) {
    const { autoClear } = renderer, bound = renderer.getRenderTarget(), refresh = renderer.shadowMap.needsUpdate
    renderer.autoClear = false
    renderer.shadowMap.needsUpdate = false
    try {
      work()
    } finally {
      renderer.setRenderTarget(bound)
      renderer.autoClear = autoClear
      renderer.shadowMap.needsUpdate = refresh
    }
  }

  function dispose() {
    release()
    for (const thing of [lampBook, lampCells, contacts.map, this.sky, this.pending]) thing?.dispose()
    this.neighbors = null
  }
  return { uniforms, extent: sky ?? extent, fixed: Boolean(sky), contact: contacts.update, sortLamps, dispose, offscreen, sun, depth,
    get bytes() {
      const pixels = this.sky ? this.sky.width * this.sky.height : 0
      return pixels * 4 + contacts.map.image.data.byteLength
    },
  }
}
