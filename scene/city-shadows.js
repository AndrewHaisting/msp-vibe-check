import * as T from 'three'
import { handheld } from './quality.js'
import { toSun } from './sky.js'

// The bridge needs centimetres. Keep its existing shadow map. The shadows
// in the surrounding streets need metres and only change with the geometry.
// Write the far walls of the closed footprints to place the contact edge at
// street level without a large receiver bias on shallow western sunlight.
export function cityShadows(renderer) {
  const width = Math.min(renderer.capabilities.maxTextureSize, handheld ? 2048 : 4096)
  const height = (width * 9) / 16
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
  // A second, vertical look records the height and average colour of the
  // nearest roof. The glass shader can then follow a reflected ray through
  // the district without a render pass per building.
  const size = handheld ? 1024 : 1536
  const roofs = new T.WebGLRenderTarget(size, size, {
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const above = new T.OrthographicCamera(-1536, 1536, 1536, -1536, 1, 400)
  above.position.set(400, 340, 550)
  above.up.set(0, 0, -1)
  above.lookAt(400, 0, 550)
  const record = new T.ShaderMaterial({
    vertexShader: `
      attribute vec3 paint;
      varying vec4 roof;
      void main() {
        roof=vec4(position.y/300.,sqrt(paint));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec4 roof;
      void main() { gl_FragColor=roof; }`,
  })
  let dirty = true
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    dirty = true
  })
  return {
    uniforms: { cityDepth: { value: map }, cityMatrix: { value: project } },
    roofs: { value: roofs.texture },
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
      casters.overrideMaterial = record
      renderer.setRenderTarget(roofs)
      renderer.render(casters, above)
      casters.overrideMaterial = null
      renderer.setRenderTarget(previous)
      renderer.shadowMap.needsUpdate = refresh
    },
  }
}
