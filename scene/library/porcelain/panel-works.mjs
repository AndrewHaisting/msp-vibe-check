import * as T from 'three'
import { localFixtures } from '../fixtures.mjs'
import { formedShape } from './forms.js'

function measure(geometry) {
  const bytes = shape => !shape ? 0 : Object.values(shape.attributes).reduce((n, a) => n + a.array.byteLength, shape.index?.array.byteLength ?? 0)
  const { proxy, mirror } = geometry.userData
  geometry.computeBoundingBox()
  return {
    instance: 'form',
    modelBytes: bytes(geometry) + bytes(proxy) + bytes(mirror),
    faces: (geometry.index?.count ?? geometry.attributes.position.count) / 3,
    unit: [...geometry.boundingBox.min, ...geometry.boundingBox.max],
  }
}

export function panelWorks({ make }, height, { tilt, centerY, depth, span, resolution }) {
  const anchor = [0, height, 0]
  const frame = new T.Matrix4().makeTranslation(...anchor)
  const mount = new T.Matrix4().makeRotationZ(tilt).setPosition(0, centerY, depth)
  const stock = {
    anchor, selfShadow: true, fixedRange: true, cast: 'directional', reflect: 'scaled',
    shader: 'scene/library/porcelain/finishes.js',
    texture: 'scene/library/porcelain/sheets.js',
  }
  const press = { ...stock, vertexColors: true }
  const maps = { anchor, tilt, span, resolution }
  const textureBytes = Math.ceil((2 * 800 * 800 * 4 + 2048 * 768 * 2 + 2048 * 1600 * 4 + 384 * 512 * 4) * 4 / 3)
  const projectionBytes = 3 * resolution * resolution
  function works(label) {
    const matrix = label ? frame.clone().multiply(mount) : frame
    const tools = localFixtures({ make }, { ...stock, circuit: Number(label) })
    function rig(options) {
      return localFixtures({ make }, { ...stock, ...options, circuit: Number(label) }, matrix)
    }
    function form(profile, surface, options = {}) {
      const shape = formedShape(profile)
      return { ...press, form: profile, surface, ...measure(shape), ...options }
    }
    function stamp(surface, profile, x = 0, y = 0, z = 0, options = {}) {
      const layout = form(profile, surface, options)
      tools.transform(layout, surface, matrix.clone().multiply(new T.Matrix4().makeTranslation(x, y, z)))
    }
    function punch(surface, paths, options, z, setup = {}) {
      const { circuit, sheet, lamps, ...style } = setup
      const profile = { kind: 'press', paths, options, circuit, sheet, lamps }
      stamp(surface, profile, 0, 0, z, style)
    }
    return { rig, form, stamp, punch, sheet: label ? [0, 0] : [tilt, centerY] }
  }
  return {
    outside: works(false), plate: works(true),
    projector: { projector: maps, textureBytes: textureBytes + projectionBytes },
  }
}
