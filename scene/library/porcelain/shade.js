import * as T from 'three'
import { shadowTarget } from '../depth.js'

export function localShadow(renderer, frame, sun, { anchor, resolution, span }) {
  const center = new T.Vector3(...anchor).applyMatrix4(frame)
  const target = shadowTarget(resolution, resolution)
  const r = span * .5
  const camera = new T.OrthographicCamera(-r, r, r, -r, 1, 33)
  camera.position.copy(center).addScaledVector(sun, 17)
  camera.layers.enable(1)
  camera.lookAt(center)
  camera.updateMatrixWorld()
  const matrix = new T.Matrix4()
    .makeScale(0.5, 0.5, 0.5)
    .setPosition(0.5, 0.5, 0.5)
    .multiply(camera.projectionMatrix)
    .multiply(camera.matrixWorldInverse)

  const scene = new T.Scene()
  scene.overrideMaterial = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false })
  function paint() {
    if (renderer.getContext().isContextLost()) return
    const previous = renderer.getRenderTarget()
    const refresh = renderer.shadowMap.needsUpdate
    try {
      renderer.shadowMap.needsUpdate = false
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
    } finally {
      renderer.setRenderTarget(previous)
      renderer.shadowMap.needsUpdate = refresh
    }
  }
  function project(meshes) {
    for (const mesh of meshes) {
      const caster = new T.InstancedMesh(mesh.geometry, scene.overrideMaterial, 0)
      caster.instanceMatrix = mesh.instanceMatrix
      caster.count = mesh.count
      caster.matrixAutoUpdate = false
      caster.matrix.copy(mesh.matrixWorld)
      scene.add(caster)
    }
    renderer.domElement.addEventListener('webglcontextrestored', paint)
    paint()
  }
  function dispose() {
    renderer.domElement.removeEventListener('webglcontextrestored', paint)
    for (const mesh of scene.children) mesh.dispose()
    scene.overrideMaterial.dispose()
    target.dispose()
  }
  return { matrix, depth: target.depthTexture, project, dispose }
}

export function applyShadow(mat) {
  const compile = mat.onBeforeCompile
  const key = mat.customProgramCacheKey()
  mat.onBeforeCompile = function (shader, r) {
    compile.call(this, shader, r)
    shader.uniforms.signMatrix = { value: this.projection?.matrix ?? new T.Matrix4() }
    shader.uniforms.signDepth = { value: this.projection?.depth ?? null }
    shader.vertexShader =
      'uniform mat4 signMatrix;\n' +
      shader.vertexShader.replace(
        '#include <shadowmap_vertex>',
        `
     #include <shadowmap_vertex>
     #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
        vDirectionalShadowCoord[0]=signMatrix*(worldPosition+vec4(.018*shadowWorldNormal,0.));
     #endif`,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <shadowmap_pars_fragment>',
      `
     #include <shadowmap_pars_fragment>
     #if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF)
        uniform highp sampler2DShadow signDepth;
        float signShadow(vec4 coord) {
           vec2 size=vec2(textureSize(signDepth,0));
           float extent=max(length(dFdx(coord.xy)),length(dFdy(coord.xy)))*size.x;
           float weight=.87*mix(1.,.34,smoothstep(1.55,4.55,extent));
           return fixedShadow(signDepth,size,weight,-.00019,1.,coord);
        }
        #undef getShadow
        #define getShadow(map,size,gain,bias,radius,coord) signShadow(coord)
     #endif`,
    )
  }
  mat.customProgramCacheKey = () => key + '|signSun'
}
