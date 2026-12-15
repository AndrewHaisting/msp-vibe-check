import * as T from 'three'
import { toSun } from './sky.js'

// At city scale the deck's shadow map misses most tubes and brackets.
// The sign sits above the trees in full sun. A single 21 m crop of the
// same light covers all of its painted surfaces at about 12 mm per texel.
export function signShadows(renderer, group) {
  const size = 1792
  const depth = new T.DepthTexture(size, size, T.UnsignedShortType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  const target = new T.WebGLRenderTarget(size, size, { depthTexture: depth, format: T.RedFormat })
  const camera = new T.OrthographicCamera(-10.5, 10.5, 10.5, -10.5, 1, 33)
  camera.position.copy(group.position).addScaledVector(toSun, 17)
  camera.lookAt(group.position)
  camera.updateMatrixWorld()
  const matrix = new T.Matrix4()
    .makeScale(0.5, 0.5, 0.5)
    .setPosition(0.5, 0.5, 0.5)
    .multiply(camera.projectionMatrix)
    .multiply(camera.matrixWorldInverse)

  // The sockets already have a filtered projection on the letter faces.
  // Leave the shared steel materials on the main directional shadow.
  const receivers = new Set(),
    fittings = []
  group.traverse((obj) => {
    if (!obj.isMesh) return
    if (obj.material.userData.fitting && obj.visible) fittings.push(obj)
    if (obj.material.userData.signPaint) receivers.add(obj.material)
  })
  // Refilling this target after context loss must leave each paint
  // shader's existing signDepth uniform and compile hook intact.
  function project() {
    if (renderer.getContext().isContextLost()) return
    const scene = new T.Scene(),
      parent = group.parent
    scene.overrideMaterial = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false })
    const previous = renderer.getRenderTarget()
    for (const obj of fittings) obj.visible = false
    scene.add(group)
    try {
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
    } finally {
      renderer.setRenderTarget(previous)
      parent.add(group)
      for (const obj of fittings) obj.visible = true
      scene.overrideMaterial.dispose()
    }
  }
  renderer.domElement.addEventListener('webglcontextrestored', project)
  project()
  for (const mat of receivers) {
    const compile = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    mat.onBeforeCompile = function (shader, r) {
      compile.call(this, shader, r)
      shader.uniforms.signMatrix = { value: matrix }
      shader.uniforms.signDepth = { value: depth }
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
      // stableShadows installs fixedShadow immediately after this include.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <shadowmap_pars_fragment>',
        `
       #include <shadowmap_pars_fragment>
       #if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF)
          uniform highp sampler2DShadow signDepth;
          float signShadow(vec4 coord) {
             vec2 size=vec2(textureSize(signDepth,0));
             // Suppress high contrast once several texels fit inside a pixel.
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
}
