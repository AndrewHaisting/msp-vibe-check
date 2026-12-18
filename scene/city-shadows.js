import * as T from 'three'
import { handheld } from './quality.js'
import { toSun } from './sky.js'

// The bridge needs centimetres. Keep its existing shadow map. The shadows
// in the surrounding streets need metres and only change with the geometry.
// Write the far walls of the closed footprints to place the contact edge at
// street level without a large receiver bias on shallow western sunlight.
export function cityShadows(renderer) {
  const width = Math.min(renderer.capabilities.maxTextureSize, handheld ? 2048 : 4096)
  const height = width * 9 / 16
  const map = new T.DepthTexture(width, height, T.UnsignedShortType)
  map.minFilter = map.magFilter = T.LinearFilter
  map.compareFunction = T.LessEqualCompare
  const target = new T.WebGLRenderTarget(width, height, { format: T.RedFormat, depthTexture: map })
  const lens = new T.OrthographicCamera(-3040, 3040, 1710, -1710, 100, 9100)
  const center = new T.Vector3(135, 44, 195)
  lens.position.copy(center).addScaledVector(toSun, 4600)
  lens.lookAt(center)
  lens.updateMatrixWorld()
  const project = new T.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
  const casters = new T.Scene()
  const depth = new T.MeshBasicMaterial({ colorWrite: false, side: T.BackSide })
  let dirty = true
  renderer.domElement.addEventListener('webglcontextrestored', () => { dirty = true })
  return {
    uniforms: { cityDepth: { value: map }, cityMatrix: { value: project } },
    cast(geometry) {
      casters.add(new T.Mesh(geometry, depth))
    },
    bake() {
      if (!dirty) return
      dirty = false
      const previous = renderer.getRenderTarget()
      const refresh = renderer.shadowMap.needsUpdate
      renderer.shadowMap.needsUpdate = false
      renderer.setRenderTarget(target)
      renderer.render(casters, lens)
      renderer.setRenderTarget(previous)
      renderer.shadowMap.needsUpdate = refresh
    },
  }
}
