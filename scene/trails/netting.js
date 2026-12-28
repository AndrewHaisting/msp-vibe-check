import * as T from 'three'
import { nearDetail } from '../detail.js'
import { netting as material } from '../library/netting.js'
import { fencePanels } from '../library/fence.mjs'

export function netting(scene, night) {
  const vertices = [],
    faces = []
  const { panel } = fencePanels({ geometry(layout, data, index) {
    const start = vertices.length / 9
    vertices.push(...data)
    for (const i of index) faces.push(start + i)
  } }, p => p)
  function finish() {
    if (!faces.length) return
    const geo = new T.BufferGeometry()
    const buf = new T.InterleavedBuffer(new Float32Array(vertices), 9)
    geo.setAttribute('position', new T.InterleavedBufferAttribute(buf, 3, 0))
    geo.setAttribute('uv', new T.InterleavedBufferAttribute(buf, 2, 3))
    geo.setAttribute('twine', new T.InterleavedBufferAttribute(buf, 4, 5))
    geo.setIndex(faces)
    const mesh = new T.Mesh(
      nearDetail(geo, 255),
      material(scene, night),
    )
    mesh.name = 'Wire fencing and netting'
    scene.add(mesh)
  }
  return { panel, finish }
}
