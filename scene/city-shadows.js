import * as T from 'three'
import { compact } from './quality.js'
import { toSun } from './sky.js'

export function cityShadows(renderer) {
  const width = Math.min(renderer.capabilities.maxTextureSize, compact ? 2048 : 4096)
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
  const size = compact ? 1024 : 1536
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
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          roof=vec4(p.y/300.,.54,.38,.27);
        #else
          roof=vec4(p.y/300.,sqrt(paint));
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*p;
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
    instances(mesh) {
      const block = new T.InstancedMesh(mesh.geometry, depth, 0)
      block.matrixAutoUpdate = false
      block.matrix.copy(mesh.matrix)
      block.instanceMatrix = mesh.instanceMatrix
      block.count = mesh.count
      casters.add(block)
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
